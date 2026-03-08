"use client";

import { useState, useEffect, use } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import {
    ArrowRight,
    MapPin,
    Upload,
    Image as ImageIcon,
    Link as LinkIcon,
    Loader2,
    Trash2,
    Share2
} from "lucide-react";
import toast from "react-hot-toast";
import Image from "next/image";

interface Project {
    id: string;
    clientName: string;
    address: string;
    status: "פעיל" | "הושלם" | "מבוטל";
    shareToken: string;
    photos?: Photo[];
}

interface Photo {
    url: string;
    tag: "לפני" | "תהליך" | "אחרי";
    visibility: "פנימי" | "לקוח" | "ציבורי";
    uploadedAt: number;
}

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const router = useRouter();
    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);

    // Edit State
    const [isEditing, setIsEditing] = useState(false);
    const [editClientName, setEditClientName] = useState("");
    const [editAddress, setEditAddress] = useState("");
    const [editStatus, setEditStatus] = useState<Project["status"]>("פעיל");
    const [isSaving, setIsSaving] = useState(false);

    // Upload State
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [selectedTag, setSelectedTag] = useState<Photo["tag"]>("תהליך");
    const [selectedVisibility, setSelectedVisibility] = useState<Photo["visibility"]>("פנימי");

    useEffect(() => {
        const fetchProject = async () => {
            try {
                const docRef = doc(db, "projects", resolvedParams.id);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = { id: docSnap.id, ...docSnap.data() } as Project;
                    setProject(data);
                    setEditClientName(data.clientName);
                    setEditAddress(data.address);
                    setEditStatus(data.status);
                } else {
                    toast.error("הפרויקט לא נמצא");
                    router.push("/");
                }
            } catch (error) {
                console.error("Error fetching project:", error);
                toast.error("שגיאה בטעינת נתוני הפרויקט");
            } finally {
                setLoading(false);
            }
        };

        fetchProject();
    }, [resolvedParams.id, router]);

    const handleSaveDetails = async () => {
        if (!project) return;
        setIsSaving(true);
        try {
            const docRef = doc(db, "projects", project.id);
            await updateDoc(docRef, {
                clientName: editClientName,
                address: editAddress,
                status: editStatus,
            });
            setProject({
                ...project,
                clientName: editClientName,
                address: editAddress,
                status: editStatus,
            });
            setIsEditing(false);
            toast.success("פרטי הפרויקט עודכנו בהצלחה");
        } catch (error) {
            console.error("Error updating project:", error);
            toast.error("שגיאה בעדכון הפרויקט");
        } finally {
            setIsSaving(false);
        }
    };

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (!files || files.length === 0 || !project) return;

        setUploading(true);
        setUploadProgress(0);

        const newPhotos = [...(project.photos || [])];

        try {
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const fileExtension = file.name.split('.').pop();
                const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExtension}`;
                const storageRef = ref(storage, `projects/${project.id}/${fileName}`);

                const uploadTask = uploadBytesResumable(storageRef, file);

                await new Promise<void>((resolve, reject) => {
                    uploadTask.on(
                        "state_changed",
                        (snapshot) => {
                            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                            setUploadProgress(progress);
                        },
                        (error) => reject(error),
                        async () => {
                            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                            newPhotos.push({
                                url: downloadURL,
                                tag: selectedTag,
                                visibility: selectedVisibility,
                                uploadedAt: Date.now(),
                            });
                            resolve();
                        }
                    );
                });
            }

            // Update Firestore with new photos array
            const docRef = doc(db, "projects", project.id);
            await updateDoc(docRef, { photos: newPhotos });
            setProject({ ...project, photos: newPhotos });
            toast.success("התמונות הועלו בהצלחה");
        } catch (error) {
            console.error("Error uploading files:", error);
            toast.error("שגיאה בהעלאת תמונות");
        } finally {
            setUploading(false);
            setUploadProgress(0);
            if (event.target) event.target.value = ''; // Reset input
        }
    };

    const copyShareLink = () => {
        if (!project) return;
        const url = `${window.location.origin}/share/${project.shareToken}`;
        navigator.clipboard.writeText(url)
            .then(() => toast.success("הקישור הועתק ללוח"))
            .catch(() => toast.error("שגיאה בהעתקת הקישור"));
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
        );
    }

    if (!project) return null;

    return (
        <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="mb-6 flex items-center gap-4">
                <button
                    onClick={() => router.push("/")}
                    className="rounded-full p-2 hover:bg-gray-200 transition-colors"
                >
                    <ArrowRight className="h-5 w-5 text-gray-600" />
                </button>
                <h1 className="text-2xl font-bold text-gray-900">חזרה ללוח הבקרה</h1>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Project Details Panel */}
                <div className="lg:col-span-1 border border-gray-200 bg-white p-6 rounded-2xl shadow-sm h-fit">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-semibold text-gray-900">פרטי הפרויקט</h2>
                        <button
                            onClick={() => setIsEditing(!isEditing)}
                            className="text-sm font-medium text-blue-600 hover:text-blue-800"
                        >
                            {isEditing ? 'ביטול' : 'עריכה'}
                        </button>
                    </div>

                    {isEditing ? (
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">שם לקוח</label>
                                <input
                                    type="text"
                                    value={editClientName}
                                    onChange={(e) => setEditClientName(e.target.value)}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">כתובת</label>
                                <input
                                    type="text"
                                    value={editAddress}
                                    onChange={(e) => setEditAddress(e.target.value)}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">סטטוס</label>
                                <select
                                    value={editStatus}
                                    onChange={(e) => setEditStatus(e.target.value as Project["status"])}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                >
                                    <option value="פעיל">פעיל</option>
                                    <option value="הושלם">הושלם</option>
                                    <option value="מבוטל">מבוטל</option>
                                </select>
                            </div>
                            <button
                                onClick={handleSaveDetails}
                                disabled={isSaving}
                                className="w-full mt-4 flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-70"
                            >
                                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : "שמור שינויים"}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-gray-500">שם לקוח</p>
                                <p className="font-medium text-gray-900">{project.clientName}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">כתובת</p>
                                <div className="flex items-center gap-1.5 font-medium text-gray-900">
                                    <MapPin className="h-4 w-4 text-gray-400" />
                                    {project.address}
                                </div>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">סטטוס</p>
                                <span className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium 
                  ${project.status === 'פעיל' ? 'bg-green-100 text-green-800' :
                                        project.status === 'הושלם' ? 'bg-gray-100 text-gray-800' :
                                            'bg-red-100 text-red-800'}`}>
                                    {project.status}
                                </span>
                            </div>

                            <div className="pt-4 border-t border-gray-100">
                                <button
                                    onClick={copyShareLink}
                                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    <Share2 className="h-4 w-4" />
                                    העתק קישור ללקוח
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Photos Panel */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Uploader */}
                    <div className="border border-gray-200 bg-white p-6 rounded-2xl shadow-sm">
                        <h2 className="text-xl font-semibold text-gray-900 mb-4">העלאת תמונות</h2>

                        <div className="grid sm:grid-cols-2 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">שלב בעבודה</label>
                                <select
                                    value={selectedTag}
                                    onChange={(e) => setSelectedTag(e.target.value as Photo["tag"])}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                >
                                    <option value="לפני">לפני</option>
                                    <option value="תהליך">תהליך</option>
                                    <option value="אחרי">אחרי</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">הרשאות צפייה</label>
                                <select
                                    value={selectedVisibility}
                                    onChange={(e) => setSelectedVisibility(e.target.value as Photo["visibility"])}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                >
                                    <option value="פנימי">פנימי בלבד</option>
                                    <option value="לקוח">לקוח</option>
                                    <option value="ציבורי">ציבורי (תיק עבודות)</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center justify-center w-full relative h-32">
                            {uploading ? (
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-white rounded-xl border-2 border-dashed border-blue-300">
                                    <div className="w-1/2 bg-gray-200 rounded-full h-2.5 mb-2">
                                        <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
                                    </div>
                                    <span className="text-sm font-medium text-blue-600">מעלה תמונות... {Math.round(uploadProgress)}%</span>
                                </div>
                            ) : (
                                <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 hover:border-blue-400 transition-colors">
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                        <Upload className="w-8 h-8 mb-2 text-gray-500" />
                                        <p className="mb-1 text-sm font-semibold text-gray-700">לחץ להעלאה או גרור תמונות לכאן</p>
                                        <p className="text-xs text-gray-500">תומך ב-JPG, PNG, WEBP (עד 10MB)</p>
                                    </div>
                                    <input id="dropzone-file" type="file" className="hidden" multiple accept="image/*" onChange={handleFileUpload} disabled={uploading} />
                                </label>
                            )}
                        </div>
                    </div>

                    {/* Gallery */}
                    <div className="border border-gray-200 bg-white p-6 rounded-2xl shadow-sm">
                        <h2 className="text-xl font-semibold text-gray-900 mb-4">גלריית הפרויקט</h2>

                        {!project.photos || project.photos.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center text-gray-500 border border-dashed rounded-xl">
                                <ImageIcon className="h-12 w-12 mb-2 text-gray-300" />
                                <p>אין תמונות בפרויקט זה</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                {project.photos.map((photo, index) => (
                                    <div key={index} className="group relative aspect-square rounded-xl bg-gray-100 overflow-hidden border border-gray-200">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={photo.url}
                                            alt={`תמונה ${photo.tag}`}
                                            className="object-cover w-full h-full"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>

                                        {/* Tags */}
                                        <div className="absolute top-2 right-2 flex flex-col gap-1">
                                            <span className="inline-flex items-center rounded bg-black/60 backdrop-blur-sm px-2 py-0.5 text-xs font-medium text-white">
                                                {photo.tag}
                                            </span>
                                            <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium 
                        ${photo.visibility === 'פנימי' ? 'bg-red-500/80 text-white' :
                                                    photo.visibility === 'לקוח' ? 'bg-blue-500/80 text-white' :
                                                        'bg-green-500/80 text-white'} backdrop-blur-sm`}>
                                                {photo.visibility}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
