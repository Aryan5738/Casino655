import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, doc, updateDoc, getDoc, getDocs, setDoc, increment } from 'firebase/firestore';
import { UserProfile, DepositRequest, WithdrawalRequest, AppSettings } from '../types';
import { Users, ArrowDownCircle, ArrowUpCircle, Settings, Check, X, Ban, Unlock, Wallet } from 'lucide-react';

export default function AdminPanel() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ upiId: '', qrCodeUrl: '' });
  const [activeTab, setActiveTab] = useState<'users' | 'deposits' | 'withdrawals' | 'settings'>('users');

  useEffect(() => {
    const unsubU = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map(d => d.data() as UserProfile));
    });
    const unsubD = onSnapshot(collection(db, 'deposits'), (snap) => {
      setDeposits(snap.docs.map(d => ({ id: d.id, ...d.data() } as DepositRequest)));
    });
    const unsubW = onSnapshot(collection(db, 'withdrawals'), (snap) => {
      setWithdrawals(snap.docs.map(d => ({ id: d.id, ...d.data() } as WithdrawalRequest)));
    });
    const unsubS = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) setSettings(doc.data() as AppSettings);
    });

    return () => { unsubU(); unsubD(); unsubW(); unsubS(); };
  }, []);

  const handleApproveDeposit = async (dep: DepositRequest) => {
    if (dep.status !== 'pending') return;
    await updateDoc(doc(db, 'deposits', dep.id), { status: 'approved' });
    await updateDoc(doc(db, 'users', dep.uid), { balance: increment(dep.amount) });
  };

  const handleRejectDeposit = async (depId: string) => {
    await updateDoc(doc(db, 'deposits', depId), { status: 'rejected' });
  };

  const handleApproveWithdrawal = async (withd: WithdrawalRequest) => {
    if (withd.status !== 'pending') return;
    const userRef = doc(db, 'users', withd.uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists() && userSnap.data().balance >= withd.amount) {
      await updateDoc(doc(db, 'withdrawals', withd.id), { status: 'approved' });
      await updateDoc(userRef, { balance: increment(-withd.amount) });
    } else {
      alert('Insufficient user balance to approve');
    }
  };

  const handleRejectWithdrawal = async (withdId: string) => {
    await updateDoc(doc(db, 'withdrawals', withdId), { status: 'rejected' });
  };

  const toggleBan = async (uid: string, currentStatus: boolean) => {
    await updateDoc(doc(db, 'users', uid), { isBanned: !currentStatus });
  };

  const updateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await setDoc(doc(db, 'settings', 'global'), settings);
    alert('Settings updated!');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-4">
        {[
          { id: 'users', label: 'Users', icon: Users },
          { id: 'deposits', label: 'Deposits', icon: ArrowDownCircle },
          { id: 'withdrawals', label: 'Withdrawals', icon: ArrowUpCircle },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl transition-all ${activeTab === tab.id ? 'bg-emerald-500 text-black font-bold' : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:border-zinc-700'}`}
          >
            <tab.icon size={18} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-950/50 border-b border-zinc-800">
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Email</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Balance</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Role</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {users.map(u => (
                  <tr key={u.uid} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4 font-medium">{u.email}</td>
                    <td className="px-6 py-4 text-emerald-400 font-bold">₹{u.balance.toLocaleString()}</td>
                    <td className="px-6 py-4 uppercase text-xs font-bold text-zinc-500">{u.role}</td>
                    <td className="px-6 py-4">
                      {u.isBanned ? (
                        <span className="text-red-400 text-xs font-bold bg-red-400/10 px-2 py-1 rounded">BANNED</span>
                      ) : (
                        <span className="text-emerald-400 text-xs font-bold bg-emerald-400/10 px-2 py-1 rounded">ACTIVE</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => toggleBan(u.uid, !!u.isBanned)}
                        className={`p-2 rounded-lg transition-colors ${u.isBanned ? 'text-emerald-400 hover:bg-emerald-400/10' : 'text-red-400 hover:bg-red-400/10'}`}
                        title={u.isBanned ? 'Unban' : 'Ban'}
                      >
                        {u.isBanned ? <Unlock size={18} /> : <Ban size={18} />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'deposits' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-950/50 border-b border-zinc-800">
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">User</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Amount</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">UTR</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {deposits.map(d => (
                  <tr key={d.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4 text-zinc-400 text-sm">{d.uid}</td>
                    <td className="px-6 py-4 font-bold">₹{d.amount}</td>
                    <td className="px-6 py-4 font-mono text-xs">{d.utr}</td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-bold px-2 py-1 rounded ${d.status === 'approved' ? 'bg-emerald-400/10 text-emerald-400' : d.status === 'rejected' ? 'bg-red-400/10 text-red-400' : 'bg-amber-400/10 text-amber-400'}`}>
                        {d.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {d.status === 'pending' && (
                        <div className="flex gap-2">
                          <button onClick={() => handleApproveDeposit(d)} className="p-2 text-emerald-400 hover:bg-emerald-400/10 rounded-lg"><Check size={18} /></button>
                          <button onClick={() => handleRejectDeposit(d.id)} className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg"><X size={18} /></button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'withdrawals' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-950/50 border-b border-zinc-800">
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">User</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Amount</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Bank Details</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {withdrawals.map(w => (
                  <tr key={w.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4 text-zinc-400 text-sm">{w.uid}</td>
                    <td className="px-6 py-4 font-bold">₹{w.amount}</td>
                    <td className="px-6 py-4 text-xs">
                      <p className="font-bold">{w.bankDetails.name}</p>
                      <p className="text-zinc-500">{w.bankDetails.accountNumber} | {w.bankDetails.ifsc}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-bold px-2 py-1 rounded ${w.status === 'approved' ? 'bg-emerald-400/10 text-emerald-400' : w.status === 'rejected' ? 'bg-red-400/10 text-red-400' : 'bg-amber-400/10 text-amber-400'}`}>
                        {w.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {w.status === 'pending' && (
                        <div className="flex gap-2">
                          <button onClick={() => handleApproveWithdrawal(w)} className="p-2 text-emerald-400 hover:bg-emerald-400/10 rounded-lg"><Check size={18} /></button>
                          <button onClick={() => handleRejectWithdrawal(w.id)} className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg"><X size={18} /></button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="p-8 max-w-2xl">
            <h2 className="text-2xl font-bold mb-6">Payment Settings</h2>
            <form onSubmit={updateSettings} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1.5">Admin UPI ID</label>
                <input
                  type="text"
                  required
                  value={settings.upiId}
                  onChange={(e) => setSettings({...settings, upiId: e.target.value})}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-emerald-500/50 outline-none"
                  placeholder="e.g. merchant@upi"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1.5">QR Code Image URL</label>
                <input
                  type="text"
                  value={settings.qrCodeUrl}
                  onChange={(e) => setSettings({...settings, qrCodeUrl: e.target.value})}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-emerald-500/50 outline-none"
                  placeholder="https://example.com/qr.png"
                />
              </div>
              <button
                type="submit"
                className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-8 py-3 rounded-xl transition-all"
              >
                Save Settings
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
