"use client";

import { useState, useEffect } from "react";
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Plus, FolderOpen, MapPin, CalendarDays, Loader2 } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { v4 as uuidv4 } from "uuid";

interface Project {
  id: string;
  clientName: string;
  address: string;
  status: "פעיל" | "הושלם" | "מבוטל";
  createdAt: any;
  shareToken: string;
}

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Project Form State
  const [newClientName, setNewClientName] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "projects"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projectsData: Project[] = [];
      snapshot.forEach((doc) => {
        projectsData.push({ id: doc.id, ...doc.data() } as Project);
      });
      setProjects(projectsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching projects:", error);
      toast.error("שגיאה בטעינת פרויקטים");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName || !newAddress) return;

    setIsCreating(true);
    try {
      const shareToken = uuidv4();
      await addDoc(collection(db, "projects"), {
        clientName: newClientName,
        address: newAddress,
        status: "פעיל",
        createdAt: serverTimestamp(),
        shareToken,
      });

      toast.success("הפרויקט נוצר בהצלחה!");
      setIsModalOpen(false);
      setNewClientName("");
      setNewAddress("");
    } catch (error) {
      console.error("Error creating project:", error);
      toast.error("שגיאה ביצירת פרויקט");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
      <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">לוח בקרה</h1>
          <p className="mt-1 text-sm text-gray-500">ניהול פרויקטים ועבודות שרברבות</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow active:scale-95"
        >
          <Plus className="h-5 w-5" />
          <span>עבודה חדשה</span>
        </button>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50/50">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50/50 py-24 text-center">
          <FolderOpen className="h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">אין פרויקטים פעילים</h3>
          <p className="mt-1 max-w-sm text-gray-500">
            התחל על ידי יצירת פרויקט חדש למעקב אחר התקדמות העבודה ושיתוף תמונות.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link
              href={`/project/${project.id}`}
              key={project.id}
              className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium 
                      ${project.status === 'פעיל' ? 'bg-green-100 text-green-800' :
                      project.status === 'הושלם' ? 'bg-gray-100 text-gray-800' :
                        'bg-red-100 text-red-800'}`}>
                    {project.status}
                  </span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 line-clamp-1 mb-2">
                  {project.clientName}
                </h3>
                <div className="space-y-2 text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="line-clamp-1">{project.address}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* New Project Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-gray-100 px-6 py-4">
              <h2 className="text-xl font-semibold text-gray-900">אינדקס עבודה חדשה</h2>
            </div>

            <form onSubmit={handleCreateProject} className="p-6">
              <div className="space-y-4">
                <div>
                  <label htmlFor="clientName" className="block text-sm font-medium text-gray-700 drop-shadow-sm mb-1">
                    שם לקוח / תיאור הפרויקט
                  </label>
                  <input
                    id="clientName"
                    type="text"
                    required
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    className="block w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-900 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                    placeholder="לדוג׳: משפחת ישראלי - תיקון נזילה"
                  />
                </div>

                <div>
                  <label htmlFor="address" className="block text-sm font-medium text-gray-700 drop-shadow-sm mb-1">
                    כתובת
                  </label>
                  <input
                    id="address"
                    type="text"
                    required
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    className="block w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-900 shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                    placeholder="רחוב, עיר"
                  />
                </div>
              </div>

              <div className="mt-8 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 rounded-xl bg-gray-100 px-4 py-3 font-medium text-gray-700 transition-colors hover:bg-gray-200"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex flex-1 items-center justify-center rounded-xl bg-blue-600 px-4 py-3 font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-70"
                >
                  {isCreating ? <Loader2 className="h-5 w-5 animate-spin" /> : "צור פרויקט"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
