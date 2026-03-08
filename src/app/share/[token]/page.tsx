"use client";

import { useState, useEffect, use } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { MapPin, Loader2, Image as ImageIcon } from "lucide-react";

interface Project {
    id: string;
    clientName: string;
    address: string;
    shareToken: string;
    photos?: Photo[];
}

interface Photo {
    url: string;
    tag: "לפני" | "תהליך" | "אחרי";
    visibility: "פנימי" | "לקוח" | "ציבורי";
    uploadedAt: number;
}

export default function SharePage({ params }: { params: Promise<{ token: string }> }) {
    const resolvedParams = use(params);
    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchSharedProject = async () => {
            try {
                const q = query(
                    collection(db, "projects"),
                    where("shareToken", "==", resolvedParams.token)
                );

                const querySnapshot = await getDocs(q);

                if (!querySnapshot.empty) {
                    const doc = querySnapshot.docs[0];
                    setProject({ id: doc.id, ...doc.data() } as Project);
                } else {
                    setError("הקישור אינו חוקי או שפג תוקפו.");
                }
            } catch (err) {
                console.error("Error fetching shared project:", err);
                setError("שגיאה בטעינת אלבום התמונות.");
            } finally {
                setLoading(false);
            }
        };

        fetchSharedProject();
    }, [resolvedParams.token]);

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
            </div>
        );
    }

    if (error || !project) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 text-center">
                <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-100 max-w-md w-full">
                    <ImageIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h1 className="text-xl font-semibold text-gray-900 mb-2">אופס!</h1>
                    <p className="text-gray-500">{error || "הפרויקט לא נמצא"}</p>
                </div>
            </div>
        );
    }

    // Filter photos to only show those marked as "לקוח" (Client)
    const clientPhotos = project.photos?.filter(p => p.visibility === "לקוח" || p.visibility === "ציבורי") || [];

    // Group photos by tag for better presentation
    const beforePhotos = clientPhotos.filter(p => p.tag === "לפני");
    const duringPhotos = clientPhotos.filter(p => p.tag === "תהליך");
    const afterPhotos = clientPhotos.filter(p => p.tag === "אחרי");

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
                <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 drop-shadow-sm">
                                מעקב התקדמות - {project.clientName}
                            </h1>
                            <div className="mt-2 flex items-center text-gray-500">
                                <MapPin className="mr-1.5 h-4 w-4 shrink-0" />
                                <span>{project.address}</span>
                            </div>
                        </div>

                        {/* Branding - Could be customized per contractor */}
                        <div className="flex items-center gap-3 bg-blue-50 px-4 py-2 rounded-xl border border-blue-100">
                            <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm">
                                ש
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-blue-900">ישראלי שרברבות</p>
                                <p className="text-xs text-blue-700">שירותי אינסטלציה מתקדמים</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
                {clientPhotos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white py-24 text-center">
                        <ImageIcon className="h-16 w-16 text-gray-300 mb-4" />
                        <h2 className="text-xl font-medium text-gray-900">עדיין אין תמונות</h2>
                        <p className="mt-2 text-gray-500">תמונות מהפרויקט שלך יופיעו כאן בקרוב.</p>
                    </div>
                ) : (
                    <div className="space-y-12">

                        {/* After Section (Show completed work first) */}
                        {afterPhotos.length > 0 && (
                            <section>
                                <div className="flex items-center gap-4 mb-6">
                                    <h2 className="text-xl font-bold text-gray-900 bg-white px-4 py-1.5 rounded-full border border-gray-200 shadow-sm">
                                        אחרי (סיום עבודה)
                                    </h2>
                                    <div className="h-px bg-gray-200 flex-1"></div>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {afterPhotos.map((photo, i) => (
                                        <PhotoCard key={i} photo={photo} />
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* During Section */}
                        {duringPhotos.length > 0 && (
                            <section>
                                <div className="flex items-center gap-4 mb-6">
                                    <h2 className="text-xl font-bold text-gray-900 bg-white px-4 py-1.5 rounded-full border border-gray-200 shadow-sm">
                                        במהלך העבודה
                                    </h2>
                                    <div className="h-px bg-gray-200 flex-1"></div>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {duringPhotos.map((photo, i) => (
                                        <PhotoCard key={i} photo={photo} />
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Before Section */}
                        {beforePhotos.length > 0 && (
                            <section>
                                <div className="flex items-center gap-4 mb-6">
                                    <h2 className="text-xl font-bold text-gray-900 bg-white px-4 py-1.5 rounded-full border border-gray-200 shadow-sm">
                                        לפני
                                    </h2>
                                    <div className="h-px bg-gray-200 flex-1"></div>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {beforePhotos.map((photo, i) => (
                                        <PhotoCard key={i} photo={photo} />
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}

function PhotoCard({ photo }: { photo: Photo }) {
    const date = new Date(photo.uploadedAt).toLocaleDateString("he-IL");

    return (
        <div className="group relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 transition-all hover:shadow-md">
            <div className="aspect-[4/3] bg-gray-100 w-full overflow-hidden relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={photo.url}
                    alt={`תמונה ${photo.tag} ב-${date}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
            </div>
            <div className="p-3">
                <p className="text-xs text-gray-500 font-medium">הועלה ב: {date}</p>
            </div>
        </div>
    );
}
