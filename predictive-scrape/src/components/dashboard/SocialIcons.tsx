import { Facebook, Instagram, Twitter, Linkedin, Link as LinkIcon, Globe, MessageSquare, Phone, Youtube, Music, Send } from "lucide-react";

interface SocialIconsProps {
    links?: string | Record<string, string>;
}

export function SocialIcons({ links }: SocialIconsProps) {
    if (!links) return <span className="text-muted-foreground/30">—</span>;

    let linkArray: string[] = [];
    if (typeof links === 'string') {
        linkArray = links.split(",").map(l => l.trim()).filter(Boolean);
    } else if (typeof links === 'object') {
        linkArray = Object.values(links).filter((v): v is string => typeof v === 'string' && !!v);
    }

    if (linkArray.length === 0) return <span className="text-muted-foreground/30">—</span>;

    return (
        <div className="flex items-center gap-2">
            {linkArray.map((link, i) => {
                const url = link.toLowerCase();

                if (url.includes("facebook.com") || url.includes("fb.com")) {
                    return <a key={i} href={link} target="_blank" rel="noreferrer" title="Facebook" className="hover:scale-110 transition-transform"><Facebook className="h-4 w-4 text-[#1877F2]" /></a>;
                }
                if (url.includes("instagram.com") || url.includes("instagr.am")) {
                    return <a key={i} href={link} target="_blank" rel="noreferrer" title="Instagram" className="hover:scale-110 transition-transform"><Instagram className="h-4 w-4 text-[#E4405F]" /></a>;
                }
                if (url.includes("twitter.com") || url.includes("x.com")) {
                    return <a key={i} href={link} target="_blank" rel="noreferrer" title="Twitter/X" className="hover:scale-110 transition-transform"><Twitter className="h-4 w-4 text-[#1DA1F2]" /></a>;
                }
                if (url.includes("linkedin.com")) {
                    return <a key={i} href={link} target="_blank" rel="noreferrer" title="LinkedIn" className="hover:scale-110 transition-transform"><Linkedin className="h-4 w-4 text-[#0A66C2]" /></a>;
                }
                if (url.includes("t.me") || url.includes("telegram.me")) {
                    return <a key={i} href={link} target="_blank" rel="noreferrer" title="Telegram" className="hover:scale-110 transition-transform"><Send className="h-4 w-4 text-[#26A5E4]" /></a>;
                }
                if (url.includes("wa.me") || url.includes("whatsapp.com")) {
                    return <a key={i} href={link} target="_blank" rel="noreferrer" title="WhatsApp" className="hover:scale-110 transition-transform"><Phone className="h-4 w-4 text-[#25D366]" /></a>;
                }
                if (url.includes("youtube.com") || url.includes("youtu.be")) {
                    return <a key={i} href={link} target="_blank" rel="noreferrer" title="YouTube" className="hover:scale-110 transition-transform"><Youtube className="h-4 w-4 text-[#FF0000]" /></a>;
                }
                if (url.includes("tiktok.com")) {
                    return <a key={i} href={link} target="_blank" rel="noreferrer" title="TikTok" className="hover:scale-110 transition-transform"><Music className="h-4 w-4 text-[#000000] dark:text-white" /></a>;
                }
                if (url.includes("vk.com") || url.includes("vkontakte.ru")) {
                    return <a key={i} href={link} target="_blank" rel="noreferrer" title="VK" className="hover:scale-110 transition-transform"><Globe className="h-4 w-4 text-[#4C75A3]" /></a>;
                }

                return <a key={i} href={link} target="_blank" rel="noreferrer" title="Social Link" className="hover:scale-110 transition-transform"><LinkIcon className="h-4 w-4 text-muted-foreground" /></a>;
            })}
        </div>
    );
}
