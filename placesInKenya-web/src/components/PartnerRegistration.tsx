import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building2, 
  Compass, 
  Utensils, 
  Hotel, 
  Ticket, 
  Camera, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft,
  Globe,
  BarChart3,
  Calendar,
  Upload,
  Plus,
  ShieldCheck,
  AlertCircle,
  FileText,
  File,
  X,
  Eye,
  Download,
  Trash2,
  Paperclip,
  Image as ImageIcon,
  FileCheck,
  ShoppingBag
} from 'lucide-react';
import { db } from '../firebase/config';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Registration } from '../types';
import { useSiteSettings } from '../hooks/useFirestore';
import { KENYA_REGIONS, ALL_SUGGESTED_TOWNS, normalizeRegionName } from '../utils/regions';

const STEPS = [
  { id: 1, title: 'Identity', icon: <Building2 className="w-5 h-5" /> },
  { id: 2, title: 'Curation', icon: <Compass className="w-5 h-5" /> },
  { id: 3, title: 'Finalize', icon: <ShieldCheck className="w-5 h-5" /> }
];

const REG_TYPES = [
  { id: 'OPERATOR', label: 'Tour Company', icon: <Building2 />, desc: 'Registered travel & safari operators' },
  { id: 'GUIDE', label: 'Private Guide', icon: <Compass />, desc: 'Licensed individual safari or city guides' },
  { id: 'RESTAURANT', label: 'Eatery / Café', icon: <Utensils />, desc: 'Local highlights & coastal masters' },
  { id: 'HOTEL', label: 'Stay / Lodge', icon: <Hotel />, desc: 'Boutique stays & wilderness lodges' },
  { id: 'SHOPPING', label: 'Store / Mall', icon: <ShoppingBag />, desc: 'Supermarkets, stores, artisan markets & malls' },
  { id: 'EXPERIENCE', label: 'Experiences', icon: <Ticket />, desc: 'Workshops, events, & cultural hosts' },
  { id: 'CREATOR', label: 'Creator', icon: <Camera />, desc: 'Travel photographers & storytellers' }
];

interface UploadedDocument {
  id: string;
  name: string;
  size: string;
  type: string;
  dataUrl: string;
  category: 'logo' | 'certificate' | 'supporting';
}

export const PartnerRegistration: React.FC = () => {
  const { settings } = useSiteSettings();
  const [step, setStep] = useState(0); // 0 is Landing, 1-3 are Form steps, 4 is Success
  const [type, setType] = useState<Registration['type'] | ''>('');
  const [formData, setFormData] = useState<Partial<Registration>>({
    businessName: '',
    email: '',
    phone: '',
    description: '',
    details: {
      services: [],
      languages: [],
      specialties: [],
      region: '',
      town: '',
      location: '',
      latitude: undefined,
      longitude: undefined
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Uploaded Document States
  const [logoDoc, setLogoDoc] = useState<UploadedDocument | null>(null);
  const [certificateDoc, setCertificateDoc] = useState<UploadedDocument | null>(null);
  const [galleryDocs, setGalleryDocs] = useState<UploadedDocument[]>([]);
  const [eventDoc, setEventDoc] = useState<UploadedDocument | null>(null);

  const [isEventRegistration, setIsEventRegistration] = useState(false);
  const [eventFormData, setEventFormData] = useState({
    title: '',
    date: '',
    description: '',
    price: 1500,
    location: '',
    category: 'FESTIVALS',
    totalCapacity: 50,
    providerName: '',
    email: '',
    phone: '',
    organizerBio: '',
    bookingLink: '',
    bookingPlatforms: [{ platform: 'Website', url: '' }] as Array<{ platform: string; url: string }>,
    imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87',
    latitude: '',
    longitude: ''
  });
  const [eventCoords, setEventCoords] = useState('');
  const [partnerCoords, setPartnerCoords] = useState('');
  const [customSpecialty, setCustomSpecialty] = useState('');

  const SUGGESTED_SPECIALTIES = [
    'Safari',
    'Luxury Safari',
    'Wildlife Tracking',
    'Big Five Photography',
    'Bird Watching',
    'Mountain Climbing',
    'Coastal & Diving',
    'Cultural Tours',
    'Hot Air Balloon',
    'Air Safaris',
    'Camping & Trekking',
    'Honeymoon Packages',
    'Urban & City Tours'
  ];

  const isOperatorRegistration = type === 'OPERATOR' || type === 'GUIDE';
  const selectedSpecialties = formData.details?.specialties || [];

  const toggleSpecialty = (spec: string) => {
    const clean = spec.trim();
    if (!clean) return;
    const exists = selectedSpecialties.some(s => s.toLowerCase() === clean.toLowerCase());
    const next = exists
      ? selectedSpecialties.filter(s => s.toLowerCase() !== clean.toLowerCase())
      : [...selectedSpecialties, clean];
    handleDetailChange('specialties', next);
  };

  const handleAddCustomSpecialty = () => {
    const entries = customSpecialty
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    if (entries.length === 0) return;

    const next = [...selectedSpecialties];
    entries.forEach((entry) => {
      if (!next.some(existing => existing.toLowerCase() === entry.toLowerCase())) {
        next.push(entry);
      }
    });
    handleDetailChange('specialties', next);
    setCustomSpecialty('');
  };

  // Smooth scroll to top when step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    category: 'logo' | 'certificate' | 'supporting' | 'event'
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

      if (!isImage && !isPdf) {
        alert(`File "${file.name}" is not a supported format. Please upload images (PNG, JPG, WEBP, SVG, etc.) or PDF files.`);
        return;
      }

      if (file.size > 8 * 1024 * 1024) {
        alert(`File "${file.name}" exceeds the maximum 8MB size limit.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const newDoc: UploadedDocument = {
          id: Math.random().toString(36).substring(2, 9),
          name: file.name,
          size: formatFileSize(file.size),
          type: file.type || (isPdf ? 'application/pdf' : 'image/png'),
          dataUrl: result,
          category: category === 'event' ? 'supporting' : category
        };

        if (category === 'logo') {
          setLogoDoc(newDoc);
        } else if (category === 'certificate') {
          setCertificateDoc(newDoc);
        } else if (category === 'supporting') {
          setGalleryDocs(prev => [...prev, newDoc]);
        } else if (category === 'event') {
          setEventDoc(newDoc);
          if (isImage) {
            setEventFormData(prev => ({ ...prev, imageUrl: result }));
          }
        }
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const handleTypeSelect = (selectedType: Registration['type']) => {
    setIsEventRegistration(false);
    setType(selectedType);
    setStep(1);
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleDetailChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      details: {
        ...prev.details,
        [field]: value
      }
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      if (isEventRegistration && (!eventFormData.email.trim() || !eventFormData.phone.trim())) {
        setError('Please provide the event organizer email and phone number.');
        setLoading(false);
        return;
      }

      if (!isEventRegistration && (type === 'OPERATOR' || type === 'GUIDE') && (!formData.details?.specialties || formData.details.specialties.length === 0)) {
        setError('Please select or add at least one specialty before submitting.');
        setLoading(false);
        return;
      }

      if (isEventRegistration) {
        const cleanPlatforms = eventFormData.bookingPlatforms
          .map(p => ({ platform: p.platform.trim() || 'Booking Link', url: p.url.trim() }))
          .filter(p => p.url.length > 0);
        const primaryBookingLink = cleanPlatforms[0]?.url || eventFormData.bookingLink || 'https://wa.me/254700000000';

        const eventId = 'custom-' + Math.random().toString(36).substr(2, 9);
        const eventData = {
          id: eventId,
          title: eventFormData.title,
          providerId: 'custom-partner',
          providerName: eventFormData.providerName,
          date: eventFormData.date ? new Date(eventFormData.date).toISOString() : new Date().toISOString(),
          description: eventFormData.description,
          price: Number(eventFormData.price) || 0,
          location: eventFormData.location,
          imageUrl: eventFormData.imageUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87',
          registrations: 0,
          category: eventFormData.category,
          totalCapacity: Number(eventFormData.totalCapacity) || 100,
          bookedCapacity: 0,
          organizer: {
            logo: eventDoc && eventDoc.type.startsWith('image/') ? eventDoc.dataUrl : 'https://images.unsplash.com/photo-1533107862482-0e6974b06ef4',
            bio: eventFormData.organizerBio || 'Verified Host of Curated events',
            rating: 5.0
          },
          gallery: eventDoc && eventDoc.type.startsWith('image/') ? [eventDoc.dataUrl] : [],
          latitude: parseFloat(eventFormData.latitude) || null,
          longitude: parseFloat(eventFormData.longitude) || null,
          bookingLink: primaryBookingLink,
          bookingPlatforms: cleanPlatforms
        };

        const eventAttachedFiles = eventDoc ? [{
          id: eventDoc.id,
          name: eventDoc.name,
          size: eventDoc.size,
          type: eventDoc.type,
          dataUrl: eventDoc.dataUrl,
          category: eventDoc.category
        }] : [];

        await addDoc(collection(db, 'registrations'), {
          type: 'EXPERIENCE',
          submissionKind: 'EVENT',
          status: 'PENDING',
          submittedAt: new Date().toISOString(),
          businessName: eventFormData.providerName,
          email: eventFormData.email.trim().toLowerCase(),
          phone: eventFormData.phone.trim(),
          event: eventData,
          description: `Curated Event listed: ${eventFormData.title}. Desc: ${eventFormData.description}`,
          details: {
            latitude: parseFloat(eventFormData.latitude) || undefined,
            longitude: parseFloat(eventFormData.longitude) || undefined,
            bookingLink: primaryBookingLink,
            bookingPlatforms: cleanPlatforms
          },
          documents: {
            photos: eventFormData.imageUrl ? [eventFormData.imageUrl] : [],
            attachedFiles: eventAttachedFiles
          }
        });

      } else {
        const allAttachedFiles = [
          ...(logoDoc ? [logoDoc] : []),
          ...(certificateDoc ? [certificateDoc] : []),
          ...galleryDocs
        ];

        const uploadedPhotos = [
          ...(logoDoc && logoDoc.type.startsWith('image/') ? [logoDoc.dataUrl] : []),
          ...galleryDocs.filter(d => d.type.startsWith('image/')).map(d => d.dataUrl)
        ];

        const normalizedReg = normalizeRegionName(formData.details?.region) || formData.details?.region?.trim() || '';
        const cleanTown = formData.details?.town?.trim() || '';
        const composedLocation = [cleanTown, normalizedReg].filter(Boolean).join(', ') || formData.details?.location || 'Kenya';

        const registrationData = {
          ...formData,
          details: {
            ...formData.details,
            specialties: formData.details?.specialties || [],
            region: normalizedReg,
            town: cleanTown,
            location: composedLocation
          },
          type,
          status: 'PENDING',
          submittedAt: new Date().toISOString(),
          documents: {
            photos: uploadedPhotos,
            logoUrl: logoDoc?.dataUrl || 'https://images.unsplash.com/photo-1599305090598-fe179d501227?auto=format&fit=crop&q=80&w=200',
            certificateUrl: certificateDoc?.dataUrl || '',
            certificateName: certificateDoc?.name || '',
            licenseUrl: certificateDoc?.dataUrl || '',
            attachedFiles: allAttachedFiles.map(d => ({
              id: d.id,
              name: d.name,
              size: d.size,
              type: d.type,
              dataUrl: d.dataUrl,
              category: d.category
            }))
          }
        };

        await addDoc(collection(db, 'registrations'), registrationData);

        const customPlaceId = 'custom-place-' + Math.random().toString(36).substr(2, 9);
        const customPlace = {
          id: customPlaceId,
          title: formData.businessName,
          category: type === 'HOTEL' ? 'HOTEL' : type === 'RESTAURANT' ? 'RESTAURANT' : type === 'SHOPPING' ? 'SHOPPING' : 'EXPERIENCE',
          region: normalizedReg || undefined,
          town: cleanTown || undefined,
          location: composedLocation,
          description: formData.description || 'Verified Partner Venue',
          imageUrl: logoDoc && logoDoc.type.startsWith('image/') ? logoDoc.dataUrl : 'https://images.unsplash.com/photo-1547448415-e9f5b28e570d',
          rating: 4.9,
          reviewsCount: 1,
          isTrending: false,
          latitude: formData.details?.latitude || null,
          longitude: formData.details?.longitude || null,
          bookingLink: formData.details?.bookingLink || ''
        };

        const existingLocalPlaces = localStorage.getItem('places_custom_partners');
        const localPlacesArr = existingLocalPlaces ? JSON.parse(existingLocalPlaces) : [];
        localPlacesArr.unshift(customPlace);
        localStorage.setItem('places_custom_partners', JSON.stringify(localPlacesArr));
      }
      setStep(4);
    } catch (err: any) {
      setError(err.message || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  if (step === 0) {
    return (
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        id="partner-registration-landing"
        className="min-h-screen bg-off-white"
        style={{ paddingTop: '80px' }}
      >
        {/* Benefits */}
        <section id="partner-benefits-section" className="pt-6 sm:pt-8 pb-12 sm:pb-16 max-w-7xl mx-auto px-6">
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
              {[
                { title: 'Global Reach', icon: <Globe />, text: 'Be discovered by international and local travellers seeking authenticity.' },
                { title: 'Verified Badge', icon: <ShieldCheck />, text: 'Build instant trust with verified partner status.' },
                { title: 'Data Engine', icon: <BarChart3 />, text: 'Track views and performance through our dashboard.' },
                { title: 'Event Access', icon: <Calendar />, text: 'Feature your events to a targeted audience of travelers.' }
              ].map((b, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }} 
                  whileInView={{ opacity: 1, y: 0 }} 
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  key={b.title} 
                  className="space-y-4"
                >
                    <div className="w-12 h-12 bg-navy text-safari flex items-center justify-center rounded-2xl shadow-md">{b.icon}</div>
                    <h3 className="text-lg font-serif font-bold text-navy">{b.title}</h3>
                    <p className="text-navy/60 font-medium text-xs sm:text-sm leading-relaxed">{b.text}</p>
                </motion.div>
              ))}
           </div>
        </section>

        {/* Registration Type Selector */}
        <section id="reg-selector" className="py-16 sm:py-20 bg-navy rounded-t-[40px] sm:rounded-t-[60px]">
           <div className="max-w-7xl mx-auto px-6 text-center space-y-12">
              <div className="space-y-2">
                 <h2 className="text-3xl md:text-5xl font-serif font-bold text-white">{settings.partnerPathTitle || 'Choose Your Path'}</h2>
                 <p className="text-white/50 text-xs sm:text-sm italic">{settings.partnerPathSubtitle || 'Select the category that best represents your professional offering.'}</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" style={{ gap: '12px' }}>
                 {REG_TYPES.map((t, i) => (
                    <motion.button 
                      initial={{ opacity: 0, scale: 0.95 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.05 }}
                      key={t.id}
                      onClick={() => handleTypeSelect(t.id as any)}
                      className="group bg-white/5 border border-white/10 rounded-2xl text-left hover:bg-white transition-all space-y-2.5 active:scale-95 cursor-pointer"
                      style={{ padding: '12px 16px' }}
                    >
                       <div className="w-10 h-10 bg-safari/20 text-safari flex items-center justify-center rounded-xl group-hover:bg-navy group-hover:text-white transition-colors">{t.icon}</div>
                       <div className="space-y-1">
                          <h4 className="text-base sm:text-lg font-serif font-bold text-white group-hover:text-navy transition-colors">{t.label}</h4>
                          <p className="text-white/40 group-hover:text-navy/60 transition-colors text-xs font-medium leading-snug">{t.desc}</p>
                       </div>
                    </motion.button>
                 ))}
              </div>

               {/* Register Event Call-out */}
               <motion.div 
                 initial={{ opacity: 0, y: 20 }}
                 whileInView={{ opacity: 1, y: 0 }}
                 viewport={{ once: true }}
                 className="mt-12 bg-gradient-to-r from-safari/20 to-navy border border-safari/20 rounded-3xl p-6 sm:p-10 text-left flex flex-col md:flex-row justify-between items-center gap-6 max-w-5xl mx-auto"
               >
                 <div className="space-y-2">
                   <h3 className="text-xl sm:text-2xl font-serif font-bold text-white">{settings.partnerEventCalloutTitle || 'Are you hosting an Event?'}</h3>
                   <p className="text-white/60 text-xs sm:text-sm leading-relaxed max-w-xl">
                     {settings.partnerEventCalloutSubtitle || 'Publish workshops, food gatherings, safaris, and cultural events directly to PlacesInKenya events.'}
                   </p>
                 </div>
                 <button 
                   onClick={() => {
                     setIsEventRegistration(true);
                     setStep(1);
                   }}
                   className="h-11 px-6 bg-safari hover:bg-safari/90 text-white font-black uppercase tracking-wider text-[9px] rounded-full flex items-center gap-2.5 shadow-lg hover:scale-[1.02] active:scale-95 transition-all shrink-0 cursor-pointer w-fit self-center sm:self-auto"
                 >
                   {settings.partnerEventCalloutButton || 'List Event Instead'} <Calendar size={14} />
                 </button>
               </motion.div>
           </div>
        </section>
      </motion.div>
    );
  }

  if (step === 4) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center p-6 bg-cover bg-center" style={{ backgroundImage: 'linear-gradient(rgba(10,17,40,0.95), rgba(10,17,40,0.95)), url("https://images.unsplash.com/photo-1547448415-e9f5b28e570d")' }}>
         <motion.div 
           initial={{ scale: 0.9, opacity: 0 }} 
           animate={{ scale: 1, opacity: 1 }}
           className="max-w-xl w-full text-center space-y-12 bg-white rounded-[60px] p-10 sm:p-20 shadow-lux"
         >
            <div className="w-24 h-24 bg-green-500 text-white flex items-center justify-center rounded-[32px] mx-auto shadow-2xl shadow-green-500/20">
               <CheckCircle2 size={48} />
            </div>
            <div className="space-y-6">
               <h2 className="text-4xl font-serif font-bold text-navy">
                 {isEventRegistration ? 'Event Published! 🎆' : 'Application Received! 🎉'}
               </h2>
               <p className="text-navy/40 text-lg italic leading-relaxed">
                  {isEventRegistration ? (
                    <> Your specialized event, <span className="text-navy font-bold leading-none">{eventFormData.title}</span>, has been successfully registered and placed on our Kenyan map. Traveler RSVP counters are active! </>
                  ) : (
                    <> Our curation team will review your application within <span className="text-navy font-bold">3-5 business days</span>. You'll receive an email at <span className="text-safari font-black">{formData.email}</span> with further instructions. </>
                  )}
               </p>
            </div>
            <div className="pt-8 grid grid-cols-2 gap-4">
               <button 
                onClick={() => window.location.href = '/'}
                className="h-11 px-4 bg-navy text-white rounded-full font-black uppercase tracking-widest text-[9px] hover:bg-navy/90 transition-all cursor-pointer"
               >
                 Back to Home
               </button>
               <button 
                onClick={() => {
                  navigator.clipboard.writeText(isEventRegistration ? `I just published high-adventure event "${eventFormData.title}" on PlacesInKenya! 🇰🇪` : 'I just applied to register on PlacesInKenya! 🇰🇪');
                  alert('Status copied to clipboard!');
                }}
                className="h-11 px-4 bg-safari text-white rounded-full font-black uppercase tracking-widest text-[9px] hover:bg-safari/90 transition-all cursor-pointer"
               >
                 Tell your network
               </button>
            </div>
         </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-off-white flex flex-col">
       <header className="pt-24 sm:pt-28 pb-4 sm:pb-6 px-6 flex justify-between items-center bg-white border-b border-navy/5">
          <div className="flex items-center gap-4">
             <div className="w-10 h-10 sm:w-12 sm:h-12 bg-navy flex items-center justify-center rounded-xl text-white">
                {isEventRegistration ? <Calendar className="w-5 h-5" /> : REG_TYPES.find(t => t.id === type)?.icon}
             </div>
             <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-navy/40">
                  {isEventRegistration ? 'Event Registry Engine' : 'Partner Application'}
                </p>
                <h3 className="font-serif font-bold text-lg sm:text-xl text-navy">
                  {isEventRegistration ? 'Publish Curated Event' : REG_TYPES.find(t => t.id === type)?.label}
                </h3>
             </div>
          </div>
          
          <div className="flex gap-2 sm:gap-3">
             {STEPS.map(s => (
                <div 
                   key={s.id} 
                   className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all ${step === s.id ? 'bg-navy text-white shadow-xl scale-105' : step > s.id ? 'bg-safari text-white' : 'bg-navy/5 text-navy/20'}`}
                >
                   {step > s.id ? <CheckCircle2 size={15} /> : s.icon}
                </div>
             ))}
          </div>
       </header>

       <main className="flex-1 flex items-center justify-center p-4 sm:p-6 py-6 sm:py-10">
          <div className="max-w-4xl w-full">
             <AnimatePresence mode="wait">
                {/* ══ FLOW A: COMPASS SPECIALIZED EVENT REGISTRATION ══ */}
                {isEventRegistration && step === 1 && (
                  <motion.div key="eventStep1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-12">
                     <div className="space-y-4">
                        <h2 className="text-4xl md:text-5xl font-serif font-bold text-navy">Event Core Profile</h2>
                        <p className="text-navy/40 text-lg italic font-light">Describe the core adventure of your upcoming curated experience.</p>
                     </div>
                     <div className="grid grid-cols-1 gap-8 text-left">
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Event Title</label>
                           <input required type="text" value={eventFormData.title} onChange={(e) => setEventFormData(prev => ({ ...prev, title: e.target.value }))} placeholder="e.g. Maasai Mara Photographic Workshop" className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                           <div className="space-y-3">
                              <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Planned Date</label>
                              <input required type="date" value={eventFormData.date} onChange={(e) => setEventFormData(prev => ({ ...prev, date: e.target.value }))} className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target" />
                           </div>
                           <div className="space-y-3">
                              <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Category</label>
                              <select value={eventFormData.category} onChange={(e) => setEventFormData(prev => ({ ...prev, category: e.target.value }))} className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target">
                                 <option value="FESTIVALS">Festivals & Celebrations</option>
                                 <option value="FOOD_DRINK">Food & Drink Pairings</option>
                                 <option value="ADVENTURES">Extreme Outdoor Adventures</option>
                                 <option value="CULTURE">Artistic Culture Workshops</option>
                                 <option value="WILDLIFE">Exclusive Wildlife Safaris</option>
                              </select>
                           </div>
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Venue General Location (City or Park)</label>
                           <input required type="text" value={eventFormData.location} onChange={(e) => setEventFormData(prev => ({ ...prev, location: e.target.value }))} placeholder="e.g. Hell's Gate National Park, Naivasha" className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target" />
                        </div>
                        
                        {/* Coordinates Input Section */}
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Coordinates (Latitude, Longitude)</label>
                           <input 
                              type="text" 
                              value={eventCoords} 
                              onChange={(e) => {
                                 const val = e.target.value;
                                 setEventCoords(val);
                                 const parts = val.split(',').map(s => s.trim());
                                 setEventFormData(prev => ({ 
                                    ...prev, 
                                    latitude: parts[0] || '', 
                                    longitude: parts[1] || '' 
                                 }));
                              }} 
                              placeholder="e.g. -0.9167, 36.3167" 
                              className="w-full h-14 bg-white border border-navy/5 rounded-full px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target" 
                           />
                           <p className="text-[9px] text-navy/25 ml-4 italic">Separate latitude and longitude with a comma (e.g. copied from Google Maps).</p>
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4 font-bold">Broad Description</label>
                           <textarea value={eventFormData.description} onChange={(e) => setEventFormData(prev => ({ ...prev, description: e.target.value }))} placeholder="Describe the journey, itinerary, activities, and specific preparation requested." className="w-full h-40 bg-white border border-navy/5 rounded-[40px] p-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all resize-none" />
                        </div>
                     </div>
                     <div className="pt-10 flex justify-between items-center gap-4">
                        <button onClick={() => setStep(0)} className="h-11 px-6 border border-navy/10 rounded-full font-black uppercase tracking-widest text-[9px] text-navy/40 hover:text-navy transition-colors cursor-pointer whitespace-nowrap">Abort</button>
                        <button disabled={!eventFormData.title || !eventFormData.location} onClick={() => setStep(2)} className="h-11 px-6 bg-navy text-white rounded-full font-black uppercase tracking-widest text-[9px] shadow-2xl flex items-center gap-2.5 hover:bg-safari transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap">Continue Details <ArrowRight size={14} /></button>
                     </div>
                  </motion.div>
                )}

                {isEventRegistration && step === 2 && (
                  <motion.div key="eventStep2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-12">
                     <div className="space-y-4">
                        <h2 className="text-4xl md:text-5xl font-serif font-bold text-navy">Host Specs & Fees</h2>
                        <p className="text-navy/40 text-lg italic font-light">Set capacity, fees, and communication endpoints for high-intent explorers.</p>
                     </div>
                     <div className="grid grid-cols-1 gap-8 text-left">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                           <div className="space-y-3">
                              <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Entry Fee (Ksh)</label>
                              <input required type="number" value={eventFormData.price} onChange={(e) => setEventFormData(prev => ({ ...prev, price: parseInt(e.target.value) || 0 }))} placeholder="e.g. 3500" className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target" />
                           </div>
                           <div className="space-y-3">
                              <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Max Capacity (Available spots)</label>
                              <input required type="number" value={eventFormData.totalCapacity} onChange={(e) => setEventFormData(prev => ({ ...prev, totalCapacity: parseInt(e.target.value) || 0 }))} placeholder="e.g. 50" className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target" />
                           </div>
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Host / Partner Brand Name</label>
                           <input required type="text" value={eventFormData.providerName} onChange={(e) => setEventFormData(prev => ({ ...prev, providerName: e.target.value }))} placeholder="e.g. Outdoor Explorers Collective" className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target" />
                        </div>
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Organizer Email</label>
                            <input required type="email" value={eventFormData.email} onChange={(e) => setEventFormData(prev => ({ ...prev, email: e.target.value }))} placeholder="you@business.co.ke" className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target" />
                          </div>
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Organizer Phone</label>
                            <input required type="tel" value={eventFormData.phone} onChange={(e) => setEventFormData(prev => ({ ...prev, phone: e.target.value }))} placeholder="+254..." className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target" />
                          </div>
                        </div>
                        <div className="space-y-3">
                           <div className="flex items-center justify-between px-4">
                              <label className="text-[10px] font-black uppercase tracking-widest text-navy/40">Booking Platform Links (TicketSasa, Mookh, Website, WhatsApp, etc.)</label>
                              <button
                                type="button"
                                onClick={() => setEventFormData(prev => ({
                                  ...prev,
                                  bookingPlatforms: [...prev.bookingPlatforms, { platform: 'Mookh', url: '' }]
                                }))}
                                className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-safari hover:text-navy transition-colors cursor-pointer"
                              >
                                <Plus size={13} /> Add Platform Link
                              </button>
                           </div>

                           <div className="space-y-3">
                              {eventFormData.bookingPlatforms.map((item, idx) => (
                                <div key={idx} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center bg-white border border-navy/10 rounded-3xl p-3">
                                  <select
                                    value={['Website', 'Mookh', 'TicketSasa', 'HustleSasa', 'Eventbrite', 'Madfun', 'WhatsApp'].includes(item.platform) ? item.platform : 'Other'}
                                    onChange={(e) => {
                                      const selected = e.target.value;
                                      const next = [...eventFormData.bookingPlatforms];
                                      next[idx] = { ...next[idx], platform: selected === 'Other' ? '' : selected };
                                      setEventFormData(prev => ({ ...prev, bookingPlatforms: next }));
                                    }}
                                    className="h-12 bg-navy/5 rounded-2xl px-4 text-xs font-bold text-navy outline-none shrink-0 sm:w-40"
                                  >
                                    <option value="Website">Website</option>
                                    <option value="Mookh">Mookh</option>
                                    <option value="TicketSasa">TicketSasa</option>
                                    <option value="HustleSasa">HustleSasa</option>
                                    <option value="Eventbrite">Eventbrite</option>
                                    <option value="Madfun">Madfun</option>
                                    <option value="WhatsApp">WhatsApp</option>
                                    <option value="Other">Custom Name</option>
                                  </select>

                                  {!['Website', 'Mookh', 'TicketSasa', 'HustleSasa', 'Eventbrite', 'Madfun', 'WhatsApp'].includes(item.platform) && (
                                    <input
                                      type="text"
                                      value={item.platform}
                                      onChange={(e) => {
                                        const next = [...eventFormData.bookingPlatforms];
                                        next[idx] = { ...next[idx], platform: e.target.value };
                                        setEventFormData(prev => ({ ...prev, bookingPlatforms: next }));
                                      }}
                                      placeholder="Platform name"
                                      className="h-12 bg-navy/5 rounded-2xl px-4 text-xs font-medium text-navy outline-none sm:w-36"
                                    />
                                  )}

                                  <input
                                    type="text"
                                    value={item.url}
                                    onChange={(e) => {
                                      const next = [...eventFormData.bookingPlatforms];
                                      next[idx] = { ...next[idx], url: e.target.value };
                                      setEventFormData(prev => ({
                                        ...prev,
                                        bookingPlatforms: next,
                                        bookingLink: next.find(p => p.url.trim())?.url || ''
                                      }));
                                    }}
                                    placeholder="https://ticketsasa.com/events/... or https://wa.me/254..."
                                    className="flex-1 h-12 bg-transparent px-4 font-medium text-navy outline-none text-sm"
                                  />

                                  {eventFormData.bookingPlatforms.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = eventFormData.bookingPlatforms.filter((_, i) => i !== idx);
                                        setEventFormData(prev => ({
                                          ...prev,
                                          bookingPlatforms: next,
                                          bookingLink: next.find(p => p.url.trim())?.url || ''
                                        }));
                                      }}
                                      className="p-2.5 text-navy/40 hover:text-red-500 transition-colors cursor-pointer self-end sm:self-center"
                                      title="Remove platform link"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  )}
                                </div>
                              ))}
                           </div>
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4 font-bold">Event Poster / Flyer Document (PDF or Images)</label>
                           {eventDoc ? (
                              <div className="bg-white border border-navy/10 rounded-3xl p-5 flex items-center justify-between gap-4 shadow-sm">
                                 <div className="flex items-center gap-3.5 min-w-0">
                                    {eventDoc.type.startsWith('image/') ? (
                                       <img src={eventDoc.dataUrl} alt={eventDoc.name} className="w-12 h-12 object-cover rounded-xl shrink-0" />
                                    ) : (
                                       <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-xl flex items-center justify-center shrink-0">
                                          <FileText size={22} />
                                       </div>
                                    )}
                                    <div className="min-w-0">
                                       <p className="font-bold text-navy text-xs truncate">{eventDoc.name}</p>
                                       <span className="text-[9px] uppercase font-black tracking-widest text-navy/40">{eventDoc.size} • {eventDoc.type.includes('pdf') ? 'PDF Document' : 'Image Asset'}</span>
                                    </div>
                                 </div>
                                 <div className="flex items-center gap-2 shrink-0">
                                    <a href={eventDoc.dataUrl} target="_blank" rel="noopener noreferrer" className="p-2 text-navy/40 hover:text-safari transition-colors" title="View Document"><Eye size={16} /></a>
                                    <button onClick={() => setEventDoc(null)} className="p-2 text-navy/40 hover:text-red-500 transition-colors" title="Remove"><Trash2 size={16} /></button>
                                 </div>
                              </div>
                           ) : (
                              <label className="h-28 rounded-3xl border-2 border-dashed border-navy/10 bg-white hover:border-safari/50 hover:bg-safari/5 flex items-center justify-center gap-4 px-6 cursor-pointer transition-all group">
                                 <input type="file" accept="image/*,.pdf,application/pdf" onChange={(e) => handleFileUpload(e, 'event')} className="hidden" />
                                 <div className="w-10 h-10 bg-navy/5 text-navy/30 group-hover:bg-safari group-hover:text-white rounded-full flex items-center justify-center transition-colors">
                                    <Upload size={18} />
                                 </div>
                                 <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-navy">Upload Event Poster / Flyer (PDF or Images)</p>
                                    <p className="text-[9px] text-navy/30 font-medium">Supports all PDF documents and PNG, JPG, WEBP images up to 8MB</p>
                                 </div>
                              </label>
                           )}
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4 font-bold">Host Bio-Editorial</label>
                           <textarea value={eventFormData.organizerBio} onChange={(e) => setEventFormData(prev => ({ ...prev, organizerBio: e.target.value }))} placeholder="Tell us briefly about the host brand, history, and curation level." className="w-full h-40 bg-white border border-navy/5 rounded-[40px] p-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all resize-none" />
                        </div>
                     </div>
                     <div className="pt-10 flex justify-between items-center gap-4">
                        <button onClick={() => setStep(1)} className="h-11 px-6 border border-navy/10 rounded-full font-black uppercase tracking-widest text-[9px] text-navy/40 hover:text-navy transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"><ArrowLeft size={14} /> Scope</button>
                        <button disabled={!eventFormData.providerName || !eventFormData.bookingPlatforms.some(p => p.url.trim())} onClick={() => setStep(3)} className="h-11 px-6 bg-navy text-white rounded-full font-black uppercase tracking-widest text-[9px] shadow-2xl flex items-center gap-2.5 hover:bg-safari transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap">Review Event <ArrowRight size={14} /></button>
                     </div>
                  </motion.div>
                )}

                {isEventRegistration && step === 3 && (
                  <motion.div key="eventStep3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-12">
                     <div className="space-y-4">
                        <h2 className="text-4xl md:text-5xl font-serif font-bold text-navy">Temporal Review</h2>
                        <p className="text-navy/40 text-lg italic font-light">Approve the accuracy of your specialized event submission.</p>
                     </div>
                     <div className="bg-white rounded-[40px] border border-navy/5 p-8 sm:p-12 space-y-10 shadow-lux text-left">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Event Title</p>
                              <p className="text-2xl font-serif font-bold text-navy leading-tight">{eventFormData.title}</p>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Host Partner</p>
                              <p className="text-2xl font-serif font-bold text-safari leading-tight">{eventFormData.providerName}</p>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Category</p>
                              <p className="font-bold text-navy text-sm uppercase tracking-wider">{eventFormData.category}</p>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Ticket Cost</p>
                              <p className="text-xl font-bold text-navy font-serif">Ksh {Number(eventFormData.price).toLocaleString()}</p>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">General Location</p>
                              <p className="text-sm font-bold text-navy/60">{eventFormData.location}</p>
                           </div>
                           {(eventFormData.latitude || eventFormData.longitude) && (
                             <div className="space-y-2">
                                <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Coordinates</p>
                                <p className="text-sm font-bold text-navy/60">Lat: {eventFormData.latitude || 'N/A'}, Lon: {eventFormData.longitude || 'N/A'}</p>
                             </div>
                           )}
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Total Capacity</p>
                              <p className="text-sm font-bold text-navy/60">{eventFormData.totalCapacity} spots</p>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Booking Platform Links</p>
                              <div className="space-y-1">
                                {eventFormData.bookingPlatforms.filter(p => p.url.trim()).map((p, idx) => (
                                  <p key={idx} className="text-xs font-bold text-safari truncate max-w-xs">
                                    <span className="text-navy/60">{p.platform || 'Booking'}:</span> {p.url}
                                  </p>
                                ))}
                              </div>
                           </div>
                        </div>
                     </div>
                     <div className="pt-10 border-t border-navy/5 text-left">
                        <div className="flex items-start gap-4">
                           <div className="w-10 h-10 bg-navy/5 text-safari flex items-center justify-center rounded-xl shrink-0"><AlertCircle size={20} /></div>
                           <p className="text-sm text-navy/40 font-medium italic leading-relaxed">I verify that all event details & specifications correspond to our actual planning. I agree that listed rates conform to our verified partner policy.</p>
                        </div>
                     </div>
                     {error && <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest bg-red-500/10 p-4 rounded-xl text-center italic">{error}</p>}
                     <div className="pt-10 flex justify-between items-center gap-4">
                        <button onClick={() => setStep(2)} className="h-11 px-6 border border-navy/10 rounded-full font-black uppercase tracking-widest text-[9px] text-navy/40 hover:text-navy transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"><ArrowLeft size={14} /> Details</button>
                        <button disabled={loading} onClick={handleSubmit} className="h-11 px-6 bg-safari text-white rounded-full font-black uppercase tracking-widest text-[9px] shadow-2xl flex items-center gap-2.5 hover:bg-safari-light transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap">{loading ? 'Processing...' : 'Publish Curated Event'} <CheckCircle2 size={14} /></button>
                     </div>
                  </motion.div>
                )}


                {/* ══ FLOW B: STANDARD BUSINESS PARTNER APPLICATION ══ */}
                {!isEventRegistration && step === 1 && (
                  <motion.div 
                    key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                    className="space-y-12"
                  >
                     <div className="space-y-4 text-left">
                        <h2 className="text-4xl md:text-5xl font-serif font-bold text-navy">Identity Profile</h2>
                        <p className="text-navy/40 text-lg italic font-light">Tell us the core narrative of your enterprise.</p>
                     </div>

                     <div className="grid grid-cols-1 gap-8 text-left">
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Legal Enterprise Name</label>
                           <input 
                             required
                             type="text" 
                             value={formData.businessName}
                             onChange={(e) => handleInputChange('businessName', e.target.value)}
                             placeholder="e.g. Serengeti Dreams Ltd"
                             className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target"
                           />
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Communication Email</label>
                           <input 
                             required
                             type="email" 
                             value={formData.email}
                             onChange={(e) => handleInputChange('email', e.target.value)}
                             placeholder="partners@yourbrand.com"
                             className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target"
                           />
                        </div>
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Primary Contact / WhatsApp Number</label>
                           <input 
                             required
                             type="tel" 
                             value={formData.phone}
                             onChange={(e) => handleInputChange('phone', e.target.value)}
                             placeholder="+254 712 345 678"
                             className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target"
                           />
                           <p className="text-[9px] text-navy/20 ml-4 italic text-left">Travelers clicking Contact Operator will connect directly to this WhatsApp number.</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <div className="space-y-3">
                              <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Region Business Is In</label>
                              <input 
                                type="text" 
                                list="pk-partner-regions"
                                value={formData.details?.region || ''}
                                onChange={(e) => {
                                  const nextRegion = e.target.value;
                                  const nextTown = formData.details?.town || '';
                                  setFormData(prev => ({
                                    ...prev,
                                    details: {
                                      ...prev.details,
                                      region: nextRegion,
                                      location: [nextTown, nextRegion].filter(Boolean).join(', ')
                                    }
                                  }));
                                }}
                                placeholder="e.g. Nairobi, Coastline, Rift Valley, Mt. Kenya"
                                className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target"
                              />
                              <datalist id="pk-partner-regions">
                                {KENYA_REGIONS.map(r => (
                                  <option key={r.id} value={r.label} />
                                ))}
                              </datalist>
                           </div>

                           <div className="space-y-3">
                              <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Town Business Is In</label>
                              <input 
                                type="text" 
                                list="pk-partner-towns"
                                value={formData.details?.town || ''}
                                onChange={(e) => {
                                  const nextTown = e.target.value;
                                  const nextRegion = formData.details?.region || '';
                                  setFormData(prev => ({
                                    ...prev,
                                    details: {
                                      ...prev.details,
                                      town: nextTown,
                                      location: [nextTown, nextRegion].filter(Boolean).join(', ')
                                    }
                                  }));
                                }}
                                placeholder="e.g. Westlands, Diani, Naivasha, Nanyuki"
                                className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target"
                              />
                              <datalist id="pk-partner-towns">
                                {(KENYA_REGIONS.find(r => r.label.toLowerCase() === normalizeRegionName(formData.details?.region).toLowerCase())?.suggestedTowns || ALL_SUGGESTED_TOWNS).map(t => (
                                  <option key={t} value={t} />
                                ))}
                              </datalist>
                           </div>
                           <p className="md:col-span-2 text-[9px] text-navy/30 ml-4 italic text-left -mt-3">Enter both your region and town so travelers can discover your business under Geographical Hub and active region towns on the map.</p>
                        </div>

                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Vendor Website URL (Optional)</label>
                           <input 
                             type="url" 
                             value={formData.details?.websiteUrl}
                             onChange={(e) => handleDetailChange('websiteUrl', e.target.value)}
                             placeholder="https://yourwebsite.com"
                             className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target"
                           />
                        </div>

                        {/* Coordinates Input Section - PARTNER REGISTRATION */}
                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Coordinates (Latitude, Longitude)</label>
                           <input 
                              type="text" 
                              value={partnerCoords}
                              onChange={(e) => {
                                 const val = e.target.value;
                                 setPartnerCoords(val);
                                 const parts = val.split(',').map(s => s.trim());
                                 const lat = parseFloat(parts[0]) || undefined;
                                 const lon = parseFloat(parts[1]) || undefined;
                                 setFormData(prev => ({
                                    ...prev,
                                    details: {
                                       ...prev.details,
                                       latitude: lat,
                                       longitude: lon
                                    }
                                 }));
                              }}
                              placeholder="e.g. -1.2921, 36.8219"
                              className="w-full h-14 bg-white border border-navy/5 rounded-full px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target"
                           />
                           <p className="text-[9px] text-navy/25 ml-4 italic">Separate latitude and longitude with a comma (e.g. copied from Google Maps).</p>
                        </div>

                        <div className="space-y-3">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Website Reservations / Booking Page URL</label>
                           <input 
                              required
                              type="url" 
                              value={formData.details?.bookingLink}
                              onChange={(e) => handleDetailChange('bookingLink', e.target.value)}
                              placeholder="https://yourwebsite.com/reservations"
                              className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all tap-target"
                           />
                           <p className="text-[9px] text-navy/20 ml-4 italic text-left">Used by the &quot;Book Online&quot; button so travelers can reserve directly on your website.</p>
                        </div>
                     </div>

                     <div className="space-y-3 text-left">
                        <div className="flex justify-between items-center px-4">
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40">Bio-Editorial</label>
                           <span className="text-[10px] font-bold text-navy/20">{formData.description?.length || 0} / 250</span>
                        </div>
                        <textarea 
                          maxLength={250}
                          value={formData.description}
                          onChange={(e) => handleInputChange('description', e.target.value)}
                          placeholder="What is the story behind your service? How do you curate the Kenyan experience?"
                          className="w-full h-40 bg-white border border-navy/5 rounded-[40px] p-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all resize-none"
                        />
                     </div>

                     <div className="pt-10 flex justify-between items-center gap-4">
                        <button onClick={prevStep} className="h-11 px-6 border border-navy/10 rounded-full font-black uppercase tracking-widest text-[9px] text-navy/40 hover:text-navy transition-colors cursor-pointer whitespace-nowrap">Abort</button>
                        <button disabled={!formData.businessName || !formData.email || !formData.details?.bookingLink} onClick={nextStep} className="h-11 px-6 bg-navy text-white rounded-full font-black uppercase tracking-widest text-[9px] shadow-2xl flex items-center gap-2.5 hover:bg-safari transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap">Continue Narrative <ArrowRight size={14} /></button>
                     </div>
                  </motion.div>
                )}

                {!isEventRegistration && step === 2 && (
                  <motion.div 
                    key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                    className="space-y-12"
                  >
                     <div className="space-y-4 text-left">
                        <h2 className="text-4xl md:text-5xl font-serif font-bold text-navy">Credentials & Assets</h2>
                        <p className="text-navy/40 text-lg italic font-light">Verify your professional status within the plateau.</p>
                     </div>

                     {type === 'GUIDE' ? (
                        <div className="space-y-8 text-left">
                           <div className="grid grid-cols-1 gap-8">
                              <div className="space-y-3">
                                 <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Guide License Number</label>
                                 <input 
                                   type="text" 
                                   placeholder="e.g. TRA-G-2024-XXXX"
                                   defaultValue={formData.details?.licenseNumber}
                                   onChange={(e) => handleDetailChange('licenseNumber', e.target.value)}
                                   className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all"
                                 />
                              </div>
                              <div className="space-y-3">
                                 <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Years of Mastery</label>
                                 <input 
                                   type="number" 
                                   placeholder="Years in the field"
                                   defaultValue={formData.details?.yearsOfExperience}
                                   onChange={(e) => handleDetailChange('yearsOfExperience', parseInt(e.target.value))}
                                   className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all"
                                 />
                              </div>
                           </div>
                        </div>
                     ) : (
                        <div className="space-y-8 text-left">
                           <div className="grid grid-cols-1 gap-8">
                              <div className="space-y-3">
                                 <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Reg. Number / KRA</label>
                                 <input 
                                   type="text" 
                                   placeholder="e.g. PVT-2023-XXXX"
                                   defaultValue={formData.details?.regNumber}
                                   onChange={(e) => handleDetailChange('regNumber', e.target.value)}
                                   className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all"
                                 />
                              </div>
                              <div className="space-y-3">
                                 <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Price Spectrum</label>
                                 <select 
                                   defaultValue={formData.details?.priceRange}
                                   onChange={(e) => handleDetailChange('priceRange', e.target.value)}
                                   className="w-full h-18 bg-white border border-navy/5 rounded-3xl px-8 font-medium text-navy focus:ring-4 focus:ring-safari/10 outline-none transition-all"
                                 >
                                    <option value="">Select Range</option>
                                    <option value="ECONOMY">Economy (Affordable)</option>
                                    <option value="BOUTIQUE">Boutique (Mid-range)</option>
                                    <option value="LUXURY">Luxury (Premium)</option>
                                    <option value="ULTRA">Ultra-Lux (Elite)</option>
                                 </select>
                              </div>
                           </div>
                           <div className="space-y-3">
                              <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Core Services</label>
                              <div className="flex flex-wrap gap-3">
                                 {['Transportation', 'Accommodation', 'Guiding', 'Equipment', 'Dining', 'Planning'].map(serv => (
                                   <button
                                     type="button"
                                     key={serv}
                                     onClick={() => {
                                       const current = formData.details?.services || [];
                                       const next = current.includes(serv) ? current.filter(s => s !== serv) : [...current, serv];
                                       handleDetailChange('services', next);
                                     }}
                                     className={`px-6 h-10 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all cursor-pointer ${formData.details?.services?.includes(serv) ? 'bg-navy border-navy text-white shadow-lg' : 'bg-white border-navy/5 text-navy/30 hover:border-navy/10'}`}
                                   >
                                     {serv}
                                   </button>
                                 ))}
                              </div>
                           </div>
                        </div>
                     )}

                     {isOperatorRegistration && (
                        <div className="space-y-4 text-left bg-white border border-navy/10 rounded-[32px] p-6 sm:p-8 shadow-sm">
                           <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                 <label className="text-[10px] font-black uppercase tracking-widest text-navy">
                                    Specialties <span className="text-safari">*</span>
                                 </label>
                                 <p className="text-xs text-navy/50 mt-0.5">
                                    Select or add as many specialties as needed (at least 1 required) so travelers can filter and find your services.
                                 </p>
                              </div>
                              <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                selectedSpecialties.length > 0
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                                 {selectedSpecialties.length > 0 ? `${selectedSpecialties.length} selected` : '1 required'}
                              </span>
                           </div>

                           {/* Add Custom Specialty Input */}
                           <div className="flex flex-col sm:flex-row gap-2.5">
                              <input
                                type="text"
                                value={customSpecialty}
                                onChange={(e) => setCustomSpecialty(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddCustomSpecialty();
                                  }
                                }}
                                placeholder="Type a custom specialty (e.g. Gorilla Trekking, Fly Fishing)..."
                                className="flex-1 h-12 bg-navy/5 focus:bg-white border border-navy/10 focus:border-safari rounded-2xl px-4 text-xs font-medium text-navy outline-none transition-all"
                              />
                              <button
                                type="button"
                                onClick={handleAddCustomSpecialty}
                                disabled={!customSpecialty.trim()}
                                className="h-12 px-5 bg-navy hover:bg-safari text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 cursor-pointer shrink-0"
                              >
                                <Plus size={14} /> Add Specialty
                              </button>
                           </div>

                           {/* Preset Multi-Select Chips */}
                           <div className="space-y-2">
                              <span className="text-[9px] font-black uppercase tracking-widest text-navy/35 block">
                                 Popular Kenya Specialties
                              </span>
                              <div className="flex flex-wrap gap-2">
                                 {SUGGESTED_SPECIALTIES.map(spec => {
                                   const isSelected = selectedSpecialties.some(
                                     s => s.toLowerCase() === spec.toLowerCase()
                                   );
                                   return (
                                     <button
                                       type="button"
                                       key={spec}
                                       onClick={() => toggleSpecialty(spec)}
                                       className={`px-4 h-9 rounded-full text-[9px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                                         isSelected
                                           ? 'bg-navy border-navy text-white shadow-md'
                                           : 'bg-off-white border-navy/10 text-navy/60 hover:border-safari hover:text-navy'
                                       }`}
                                     >
                                       {spec}
                                     </button>
                                   );
                                 })}
                              </div>
                           </div>

                           {/* Custom / Selected Specialties Summary */}
                           {selectedSpecialties.some(
                             s => !SUGGESTED_SPECIALTIES.some(p => p.toLowerCase() === s.toLowerCase())
                           ) && (
                             <div className="space-y-2 pt-2 border-t border-navy/5">
                                <span className="text-[9px] font-black uppercase tracking-widest text-navy/35 block">
                                   Added Custom Specialties
                                </span>
                                <div className="flex flex-wrap gap-2">
                                   {selectedSpecialties
                                     .filter(s => !SUGGESTED_SPECIALTIES.some(p => p.toLowerCase() === s.toLowerCase()))
                                     .map(spec => (
                                       <span
                                         key={spec}
                                         className="inline-flex items-center gap-1.5 px-3.5 h-8 bg-safari text-white rounded-full text-[9px] font-black uppercase tracking-wider shadow-sm"
                                       >
                                         <span>{spec}</span>
                                         <button
                                           type="button"
                                           onClick={() => toggleSpecialty(spec)}
                                           className="hover:opacity-75 cursor-pointer"
                                           title={`Remove ${spec}`}
                                         >
                                           <X size={11} />
                                         </button>
                                       </span>
                                     ))}
                                </div>
                             </div>
                           )}

                           {selectedSpecialties.length === 0 && (
                             <p className="text-[11px] font-semibold text-amber-700 flex items-center gap-1.5 pt-1">
                                <AlertCircle size={13} className="shrink-0" />
                                Please select or add at least one specialty to continue.
                             </p>
                           )}
                        </div>
                     )}

                     <div className="space-y-6 text-left">
                        <div>
                           <label className="text-[10px] font-black uppercase tracking-widest text-navy/40 ml-4">Verification Assets & Documents (Images & PDF)</label>
                           <p className="text-navy/30 text-xs ml-4 mt-1">Upload enterprise credentials, official licences, brand logos, or media photos. Accepts all image formats and PDF files.</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           {/* Logo / Profile Upload */}
                           <div className="space-y-2">
                              <span className="text-[9px] font-black uppercase tracking-widest text-navy/40 ml-2">Logo or Profile Photo</span>
                              {logoDoc ? (
                                 <div className="h-44 rounded-[32px] border border-navy/10 bg-white p-5 flex flex-col justify-between shadow-sm relative overflow-hidden group">
                                    <div className="flex items-center gap-4">
                                       {logoDoc.type.startsWith('image/') ? (
                                          <img src={logoDoc.dataUrl} alt={logoDoc.name} className="w-14 h-14 object-cover rounded-2xl border border-navy/10" />
                                       ) : (
                                          <div className="w-14 h-14 bg-safari/10 text-safari rounded-2xl flex items-center justify-center shrink-0">
                                             <FileText size={24} />
                                          </div>
                                       )}
                                       <div className="min-w-0 flex-1">
                                          <p className="font-bold text-navy text-xs truncate">{logoDoc.name}</p>
                                          <span className="text-[9px] font-black uppercase tracking-widest text-navy/40 block mt-0.5">{logoDoc.size} • {logoDoc.type.includes('pdf') ? 'PDF Document' : 'Image'}</span>
                                       </div>
                                    </div>
                                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-navy/5">
                                       <a href={logoDoc.dataUrl} target="_blank" rel="noopener noreferrer" className="h-8 px-3 bg-navy/5 hover:bg-safari hover:text-white text-navy text-[9px] font-bold rounded-full flex items-center gap-1 transition-colors">
                                          <Eye size={12} /> <span>View</span>
                                       </a>
                                       <button onClick={() => setLogoDoc(null)} className="h-8 px-3 bg-red-500/10 hover:bg-red-500 hover:text-white text-red-500 text-[9px] font-bold rounded-full flex items-center gap-1 transition-colors">
                                          <Trash2 size={12} /> <span>Remove</span>
                                       </button>
                                    </div>
                                 </div>
                              ) : (
                                 <label className="h-44 rounded-[32px] border-2 border-dashed border-navy/10 bg-white hover:border-safari/50 hover:bg-safari/5 flex flex-col items-center justify-center p-6 space-y-3 cursor-pointer transition-all group text-center">
                                    <input type="file" accept="image/*,.pdf,application/pdf" onChange={(e) => handleFileUpload(e, 'logo')} className="hidden" />
                                    <div className="w-12 h-12 bg-navy/5 text-navy/20 rounded-full flex items-center justify-center group-hover:bg-safari group-hover:text-white transition-colors">
                                       <Upload size={20} />
                                    </div>
                                    <div>
                                       <p className="text-[10px] font-black uppercase tracking-widest text-navy">Upload Logo / Avatar</p>
                                       <p className="text-[9px] font-medium text-navy/30 mt-0.5">PNG, JPG, WEBP, SVG or PDF</p>
                                    </div>
                                 </label>
                              )}
                           </div>

                           {/* License / Certificate Upload */}
                           <div className="space-y-2">
                              <span className="text-[9px] font-black uppercase tracking-widest text-navy/40 ml-2">License or Certificate Document</span>
                              {certificateDoc ? (
                                 <div className="h-44 rounded-[32px] border border-navy/10 bg-white p-5 flex flex-col justify-between shadow-sm relative overflow-hidden group">
                                    <div className="flex items-center gap-4">
                                       {certificateDoc.type.startsWith('image/') ? (
                                          <img src={certificateDoc.dataUrl} alt={certificateDoc.name} className="w-14 h-14 object-cover rounded-2xl border border-navy/10" />
                                       ) : (
                                          <div className="w-14 h-14 bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center shrink-0">
                                             <FileText size={24} />
                                          </div>
                                       )}
                                       <div className="min-w-0 flex-1">
                                          <p className="font-bold text-navy text-xs truncate">{certificateDoc.name}</p>
                                          <span className="text-[9px] font-black uppercase tracking-widest text-navy/40 block mt-0.5">{certificateDoc.size} • {certificateDoc.type.includes('pdf') ? 'PDF Document' : 'Image'}</span>
                                       </div>
                                    </div>
                                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-navy/5">
                                       <a href={certificateDoc.dataUrl} target="_blank" rel="noopener noreferrer" className="h-8 px-3 bg-navy/5 hover:bg-safari hover:text-white text-navy text-[9px] font-bold rounded-full flex items-center gap-1 transition-colors">
                                          <Eye size={12} /> <span>View Document</span>
                                       </a>
                                       <button onClick={() => setCertificateDoc(null)} className="h-8 px-3 bg-red-500/10 hover:bg-red-500 hover:text-white text-red-500 text-[9px] font-bold rounded-full flex items-center gap-1 transition-colors">
                                          <Trash2 size={12} /> <span>Remove</span>
                                       </button>
                                    </div>
                                 </div>
                              ) : (
                                 <label className="h-44 rounded-[32px] border-2 border-dashed border-navy/10 bg-white hover:border-safari/50 hover:bg-safari/5 flex flex-col items-center justify-center p-6 space-y-3 cursor-pointer transition-all group text-center">
                                    <input type="file" accept="image/*,.pdf,application/pdf" onChange={(e) => handleFileUpload(e, 'certificate')} className="hidden" />
                                    <div className="w-12 h-12 bg-navy/5 text-navy/20 rounded-full flex items-center justify-center group-hover:bg-safari group-hover:text-white transition-colors">
                                       <ShieldCheck size={20} />
                                    </div>
                                    <div>
                                       <p className="text-[10px] font-black uppercase tracking-widest text-navy">Upload License / Certificate PDF</p>
                                       <p className="text-[9px] font-medium text-navy/30 mt-0.5">KRA PIN, TRA License, or Permit (PDF & Images)</p>
                                    </div>
                                 </label>
                              )}
                           </div>
                        </div>

                        {/* Additional Gallery / Supporting Documents */}
                        <div className="space-y-3 pt-2">
                           <div className="flex items-center justify-between">
                              <span className="text-[9px] font-black uppercase tracking-widest text-navy/40 ml-2">Additional Supporting Documents & Media</span>
                              <label className="h-8 px-4 bg-navy/5 hover:bg-navy text-navy hover:text-white rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer transition-all">
                                 <input type="file" accept="image/*,.pdf,application/pdf" multiple onChange={(e) => handleFileUpload(e, 'supporting')} className="hidden" />
                                 <Plus size={12} /> <span>Attach More Files</span>
                              </label>
                           </div>

                           {galleryDocs.length > 0 ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                 {galleryDocs.map((doc) => (
                                    <div key={doc.id} className="bg-white border border-navy/5 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-sm">
                                       <div className="flex items-center gap-3 min-w-0">
                                          {doc.type.startsWith('image/') ? (
                                             <img src={doc.dataUrl} alt={doc.name} className="w-10 h-10 object-cover rounded-xl shrink-0" />
                                          ) : (
                                             <div className="w-10 h-10 bg-navy/5 text-navy/40 rounded-xl flex items-center justify-center shrink-0">
                                                <FileText size={18} />
                                             </div>
                                          )}
                                          <div className="min-w-0">
                                             <p className="font-bold text-navy text-xs truncate">{doc.name}</p>
                                             <span className="text-[9px] font-medium text-navy/30 block">{doc.size} • {doc.type.includes('pdf') ? 'PDF Document' : 'Image Asset'}</span>
                                          </div>
                                       </div>
                                       <div className="flex items-center gap-1 shrink-0">
                                          <a href={doc.dataUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 text-navy/30 hover:text-safari transition-colors"><Eye size={14} /></a>
                                          <button onClick={() => setGalleryDocs(prev => prev.filter(d => d.id !== doc.id))} className="p-1.5 text-navy/30 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                                       </div>
                                    </div>
                                 ))}
                              </div>
                           ) : (
                              <p className="text-[10px] text-navy/30 italic ml-4">No additional files attached yet. You can attach supporting brochures, additional photos, or ID documents above.</p>
                           )}
                        </div>
                     </div>

                     <div className="pt-10 flex justify-between items-center gap-4">
                        <button onClick={prevStep} className="h-11 px-6 border border-navy/10 rounded-full font-black uppercase tracking-widest text-[9px] text-navy/40 hover:text-navy transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"><ArrowLeft size={14} /> Identity</button>
                        <button
                          disabled={isOperatorRegistration && selectedSpecialties.length === 0}
                          onClick={nextStep}
                          className="h-11 px-6 bg-navy text-white rounded-full font-black uppercase tracking-widest text-[9px] shadow-2xl flex items-center gap-2.5 hover:bg-safari transition-all disabled:opacity-40 cursor-pointer whitespace-nowrap"
                        >
                          Review Application <ArrowRight size={14} />
                        </button>
                     </div>
                  </motion.div>
                )}

                {!isEventRegistration && step === 3 && (
                  <motion.div 
                    key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                    className="space-y-12"
                  >
                     <div className="space-y-4 text-left">
                        <h2 className="text-4xl md:text-5xl font-serif font-bold text-navy">Final Curation</h2>
                        <p className="text-navy/40 text-lg italic font-light">Confirm the integrity of your submission.</p>
                     </div>
                     <div className="bg-white rounded-[24px] sm:rounded-[40px] border border-navy/5 p-6 sm:p-12 space-y-10 shadow-lux text-left">
                        <div className="grid grid-cols-1 gap-10">
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Enterprise</p>
                              <p className="text-xl sm:text-2xl font-serif font-bold text-navy">{formData.businessName}</p>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Registry Class</p>
                              <div className="flex items-center gap-2">
                                 <div className="w-6 h-6 bg-safari/10 text-safari rounded-lg flex items-center justify-center">
                                    {REG_TYPES.find(t => t.id === type)?.icon && React.cloneElement(REG_TYPES.find(t => t.id === type)?.icon as React.ReactElement<any>, { size: 14 })}
                                 </div>
                                 <p className="font-bold text-navy text-sm uppercase tracking-wider">{type}</p>
                               </div>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Direct Endpoint</p>
                              <p className="text-sm sm:text-base font-bold text-navy/60">{formData.email}</p>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Mobile Secure</p>
                              <p className="text-sm sm:text-base font-bold text-navy/60">{formData.phone}</p>
                           </div>
                           {(formData.details?.region || formData.details?.town) && (
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                               {formData.details?.region && (
                                 <div className="space-y-2">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Region</p>
                                    <p className="text-sm sm:text-base font-bold text-navy/70">{formData.details.region}</p>
                                 </div>
                               )}
                               {formData.details?.town && (
                                 <div className="space-y-2">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Town</p>
                                    <p className="text-sm sm:text-base font-bold text-navy/70">{formData.details.town}</p>
                                 </div>
                               )}
                             </div>
                           )}
                           {formData.details?.bookingLink && (
                             <div className="space-y-2">
                                <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Booking Endpoint</p>
                                <p className="text-sm sm:text-base font-bold text-safari truncate">{formData.details.bookingLink}</p>
                             </div>
                           )}
                           {formData.details?.latitude && (
                             <div className="space-y-2 col-span-1">
                                <p className="text-[9px] font-black uppercase tracking-widest text-navy/20 font-bold">Coordinates</p>
                                <p className="text-sm text-navy/60">Lat: {formData.details.latitude}, Lon: {formData.details.longitude}</p>
                             </div>
                           )}
                           {isOperatorRegistration && selectedSpecialties.length > 0 && (
                             <div className="space-y-2 col-span-1">
                                <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Specialties</p>
                                <div className="flex flex-wrap gap-2">
                                  {selectedSpecialties.map(spec => (
                                    <span key={spec} className="px-3 py-1 bg-navy/5 text-navy rounded-full text-[10px] font-bold uppercase tracking-wider">
                                      {spec}
                                    </span>
                                  ))}
                                </div>
                             </div>
                           )}

                           {/* Attached Verification Documents Summary */}
                           <div className="space-y-3 col-span-1 pt-4 border-t border-navy/5">
                              <p className="text-[9px] font-black uppercase tracking-widest text-navy/20">Attached Verification Documents & Media</p>
                              {(logoDoc || certificateDoc || galleryDocs.length > 0) ? (
                                 <div className="flex flex-wrap gap-3 pt-1">
                                    {logoDoc && (
                                       <div className="px-3.5 py-2 bg-navy/5 border border-navy/10 rounded-2xl flex items-center gap-2.5">
                                          {logoDoc.type.startsWith('image/') ? (
                                             <img src={logoDoc.dataUrl} alt={logoDoc.name} className="w-6 h-6 object-cover rounded-lg" />
                                          ) : (
                                             <FileText size={14} className="text-safari" />
                                          )}
                                          <div>
                                             <p className="text-[10px] font-bold text-navy truncate max-w-[140px]">{logoDoc.name}</p>
                                             <span className="text-[8px] font-black uppercase tracking-wider text-navy/40">Logo Asset</span>
                                          </div>
                                       </div>
                                    )}
                                    {certificateDoc && (
                                       <div className="px-3.5 py-2 bg-navy/5 border border-navy/10 rounded-2xl flex items-center gap-2.5">
                                          <ShieldCheck size={16} className="text-safari shrink-0" />
                                          <div>
                                             <p className="text-[10px] font-bold text-navy truncate max-w-[140px]">{certificateDoc.name}</p>
                                             <span className="text-[8px] font-black uppercase tracking-wider text-navy/40">License / Permit</span>
                                          </div>
                                       </div>
                                    )}
                                    {galleryDocs.map(doc => (
                                       <div key={doc.id} className="px-3.5 py-2 bg-navy/5 border border-navy/10 rounded-2xl flex items-center gap-2.5">
                                          {doc.type.startsWith('image/') ? (
                                             <img src={doc.dataUrl} alt={doc.name} className="w-6 h-6 object-cover rounded-lg" />
                                          ) : (
                                             <FileText size={14} className="text-navy/50" />
                                          )}
                                          <div>
                                             <p className="text-[10px] font-bold text-navy truncate max-w-[120px]">{doc.name}</p>
                                             <span className="text-[8px] font-black uppercase tracking-wider text-navy/40">{doc.type.includes('pdf') ? 'PDF Doc' : 'Image'}</span>
                                          </div>
                                       </div>
                                    ))}
                                 </div>
                              ) : (
                                 <p className="text-xs text-navy/40 italic">No verification documents uploaded. You can go back to Curation step to attach licences or logos.</p>
                              )}
                           </div>
                        </div>
                     </div>

                     <div className="pt-10 border-t border-navy/5 text-left">
                        <div className="flex items-start gap-4">
                           <div className="w-10 h-10 bg-navy/5 text-safari flex items-center justify-center rounded-xl shrink-0"><AlertCircle size={20} /></div>
                           <p className="text-sm text-navy/40 font-medium italic leading-relaxed">
                              I verify that all information provided is accurate and representational of our actual operations. 
                              I agree to the <span className="text-safari font-bold underline cursor-pointer">Partner Code of Conduct</span>.
                           </p>
                        </div>
                     </div>

                     {error && <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest bg-red-500/10 p-4 rounded-xl text-center italic">{error}</p>}

                     <div className="pt-10 flex justify-between items-center gap-4">
                        <button onClick={prevStep} className="h-11 px-6 border border-navy/10 rounded-full font-black uppercase tracking-widest text-[9px] text-navy/40 hover:text-navy transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"><ArrowLeft size={14} /> Details</button>
                        <button 
                          disabled={loading}
                          onClick={handleSubmit} 
                          className="h-11 px-6 bg-safari text-white rounded-full font-black uppercase tracking-widest text-[9px] shadow-2xl flex items-center gap-2.5 hover:bg-safari-light transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                           {loading ? 'Processing...' : 'Submit Application'} <CheckCircle2 size={14} />
                        </button>
                     </div>
                  </motion.div>
                )}
             </AnimatePresence>
          </div>
       </main>

       <footer className="py-12 border-t border-navy/5 text-center">
          <p className="text-[9px] font-black uppercase tracking-[0.4em] text-navy/10">Synchronized via Secure Cloud Registry</p>
       </footer>
    </div>
  );
};
