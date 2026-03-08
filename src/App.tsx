import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { UserProfile } from './types';
import Auth from './components/Auth';
import UserDashboard from './components/UserDashboard';
import AdminPanel from './components/AdminPanel';
import Games from './components/Games';
import { LogOut, LayoutDashboard, ShieldCheck, Gamepad2 } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'dashboard' | 'admin' | 'games'>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const userDoc = doc(db, 'users', u.uid);
        const snap = await getDoc(userDoc);
        if (!snap.exists()) {
          const newProfile: UserProfile = {
            uid: u.uid,
            email: u.email || '',
            balance: 0,
            role: u.email === 'jugindde45@gmail.com' ? 'admin' : 'user',
            isBanned: false
          };
          await setDoc(userDoc, newProfile);
        }

        const unsubProfile = onSnapshot(userDoc, (doc) => {
          setProfile(doc.data() as UserProfile);
          setLoading(false);
        });
        return () => unsubProfile();
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400">
        <div className="animate-pulse">Loading Royal Casino...</div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  if (profile?.isBanned) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-red-500 p-8 text-center">
        <div>
          <h1 className="text-3xl font-bold mb-4">Account Banned</h1>
          <p>Your account has been suspended by the administrator.</p>
          <button 
            onClick={() => signOut(auth)}
            className="mt-6 px-6 py-2 bg-zinc-800 text-white rounded-lg hover:bg-zinc-700 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <nav className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <span className="font-bold text-black text-xl">R</span>
              </div>
              <span className="text-xl font-bold tracking-tight">Royal Casino</span>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-1 bg-zinc-800/50 px-3 py-1.5 rounded-full border border-zinc-700/50">
                <span className="text-xs text-zinc-400 uppercase font-semibold tracking-wider mr-2">Balance</span>
                <span className="text-emerald-400 font-bold">₹{profile?.balance.toLocaleString()}</span>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setView('dashboard')}
                  className={`p-2 rounded-lg transition-colors ${view === 'dashboard' ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
                  title="Dashboard"
                >
                  <LayoutDashboard size={20} />
                </button>
                <button 
                  onClick={() => setView('games')}
                  className={`p-2 rounded-lg transition-colors ${view === 'games' ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
                  title="Games"
                >
                  <Gamepad2 size={20} />
                </button>
                {profile?.role === 'admin' && (
                  <button 
                    onClick={() => setView('admin')}
                    className={`p-2 rounded-lg transition-colors ${view === 'admin' ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
                    title="Admin Panel"
                  >
                    <ShieldCheck size={20} />
                  </button>
                )}
                <button 
                  onClick={() => signOut(auth)}
                  className="p-2 text-zinc-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                  title="Sign Out"
                >
                  <LogOut size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'dashboard' && <UserDashboard profile={profile!} />}
        {view === 'games' && <Games profile={profile!} />}
        {view === 'admin' && profile?.role === 'admin' && <AdminPanel />}
      </main>
    </div>
  );
}
