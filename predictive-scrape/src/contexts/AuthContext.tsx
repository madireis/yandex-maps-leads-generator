/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from "react";
import { api, User } from "@/lib/api-client";

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (formData: FormData) => Promise<void>;
    register: (email: string, password: string) => Promise<void>;
    logout: () => void;
    updateUser: (data: Partial<User> & { password?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchUser = async () => {
        try {
            if (api.getToken()) {
                const u = await api.getMe();
                setUser(u);
            }
        } catch (err) {
            console.error("Failed to fetch user:", err);
            api.setToken(null);
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUser();
    }, []);

    const login = async (formData: FormData) => {
        await api.login(formData);
        await fetchUser();
    };

    const register = async (email: string, password: string) => {
        await api.register(email, password);
    };

    const logout = () => {
        api.setToken(null);
        setUser(null);
    };

    const updateUser = async (data: Partial<User> & { password?: string }) => {
        const updatedUser = await api.updateMe(data);
        setUser(updatedUser);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
