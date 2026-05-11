/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from "react";
import { api, Workspace } from "../lib/api-client";

interface WorkspaceContextType {
    activeWorkspace: Workspace | null;
    workspaces: Workspace[];
    setActiveWorkspace: (workspace: Workspace) => void;
    addWorkspace: (name: string) => Promise<void>;
    isLoading: boolean;
    refreshWorkspaces: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
    const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
    const [activeWorkspace, setActiveWorkspaceState] = useState<Workspace | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const refreshWorkspaces = async () => {
        try {
            const data = await api.getWorkspaces();
            setWorkspaces(data);

            // Handle active workspace selection
            const savedId = api.getWorkspaceId();
            if (savedId) {
                const found = data.find(w => w.id === savedId);
                if (found) {
                    setActiveWorkspaceState(found);
                } else if (data && data.length > 0) {
                    setActiveWorkspace(data[0]);
                }
            } else if (data && data.length > 0) {
                setActiveWorkspace(data[0]);
            }
        } catch (error) {
            console.error("Failed to fetch workspaces:", error);
        } finally {
            setIsLoading(false);
        }
    };

    // Pre-determine activeWorkspace from ID if exists (optimistic)
    useEffect(() => {
        const savedId = api.getWorkspaceId();
        if (savedId && !activeWorkspace) {
            // We don't have the full object yet, but we know the ID
            // refreshWorkspaces will populate the full object
        }
        refreshWorkspaces();
    }, []);

    const setActiveWorkspace = (workspace: Workspace) => {
        setActiveWorkspaceState(workspace);
        api.setWorkspaceId(workspace.id);
    };

    const addWorkspace = async (name: string) => {
        try {
            const newWs = await api.createWorkspace(name);
            setWorkspaces(prev => [...prev, newWs]);
            setActiveWorkspace(newWs);
        } catch (error) {
            console.error("Failed to create workspace:", error);
            throw error;
        }
    };

    return (
        <WorkspaceContext.Provider value={{
            activeWorkspace,
            workspaces,
            setActiveWorkspace,
            addWorkspace,
            isLoading,
            refreshWorkspaces
        }}>
            {children}
        </WorkspaceContext.Provider>
    );
}

export function useWorkspaces() {
    const context = useContext(WorkspaceContext);
    if (context === undefined) {
        throw new Error("useWorkspaces must be used within a WorkspaceProvider");
    }
    return context;
}
