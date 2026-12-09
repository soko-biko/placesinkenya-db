import React, { useState, useEffect, useRef } from 'react';
import { Users, Calendar, MapPin, Star } from 'lucide-react';
import { Container } from './Container';
import { useSiteSettings } from '../hooks/useFirestore';
import { DEFAULT_SITE_SETTINGS } from '../firebase/services';

export const StatsBar: React.FC = () => {
    const { settings } = useSiteSettings();
    const icons = [<MapPin size={18} />, <Calendar size={18} />, <Users size={18} />, <Star size={18} />];
    const configuredStats = settings.statsItems?.length ? settings.statsItems : DEFAULT_SITE_SETTINGS.statsItems!;
    const stats = configuredStats.map((item, idx) => ({
        label: item.label,
        value: Number(item.value) || 0,
        suffix: item.suffix ?? '',
        icon: icons[idx % icons.length]
    }));

    const [isVisible, setIsVisible] = useState(false);
    const sectionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) setIsVisible(true);
            },
            { threshold: 0.1 }
        );

        if (sectionRef.current) observer.observe(sectionRef.current);
        return () => observer.disconnect();
    }, []);

    return (
        <section ref={sectionRef} className="py-12 sm:py-16 bg-navy text-white overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
            <Container className="relative z-10">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-12 md:gap-16">
                    {stats.map((stat, i) => (
                        <div key={i} className="flex flex-col items-center text-center space-y-3 group">
                            <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-safari group-hover:scale-110 group-hover:bg-safari group-hover:text-white transition-all duration-500">
                                {stat.icon}
                            </div>
                            <div className="space-y-0.5">
                                <h3 className="text-[clamp(1.5rem,4vw,2.5rem)] font-serif font-bold text-white tracking-tight leading-none">
                                    {isVisible ? <CountUp end={stat.value} duration={2000} decimals={stat.value % 1 !== 0 ? 1 : 0} /> : '0'}
                                    <span className="text-safari">{stat.suffix}</span>
                                </h3>
                                <p className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.3em] text-white/40 mt-1">{stat.label}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </Container>
        </section>
    );
};

const CountUp: React.FC<{ end: number; duration: number; decimals?: number }> = ({ end, duration, decimals = 0 }) => {
    const [count, setCount] = useState(0);

    useEffect(() => {
        let startTime: number | null = null;
        const step = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            setCount(progress * end);
            if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }, [end, duration]);

    return <span>{count.toFixed(decimals)}</span>;
};
