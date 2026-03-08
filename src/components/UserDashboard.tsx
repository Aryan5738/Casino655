import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, orderBy, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { UserProfile, DepositRequest, WithdrawalRequest, AppSettings } from '../types';
import { Plus, ArrowUpRight, History, CreditCard, Landmark, CheckCircle2, XCircle, Clock, QrCode } from 'lucide-react';

export default function UserDashboard({ profile }: { profile: UserProfile }) {
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw' | 'history' | 'bank'>('deposit');
  
  // Form states
  const [depositAmount, setDepositAmount] = useState('');
  const [utr, setUtr] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankForm, setBankForm] = useState({
    accountNumber: profile.bankDetails?.accountNumber || '',
    ifsc: profile.bankDetails?.ifsc || '',
    name: profile.bankDetails?.name || ''
  });

  useEffect(() => {
    const qD = query(collection(db, 'deposits'), where('uid', '==', profile.uid), orderBy('timestamp', 'desc'));
    const unsubD = onSnapshot(qD, (snap) => {
      setDeposits(snap.docs.map(d => ({ id: d.id, ...d.data() } as DepositRequest)));
    });

    const qW = query(collection(db, 'withdrawals'), where('uid', '==', profile.uid), orderBy('timestamp', 'desc'));
    const unsubW = onSnapshot(qW, (snap) => {
      setWithdrawals(snap.docs.map(d => ({ id: d.id, ...d.data() } as WithdrawalRequest)));
    });

    const unsubS = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) setSettings(doc.data() as AppSettings);
    });

    return () => { unsubD(); unsubW(); unsubS(); };
  }, [profile.uid]);

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositAmount || !utr) return;
    await addDoc(collection(db, 'deposits'), {
      uid: profile.uid,
      amount: Number(depositAmount),
      utr,
      status: 'pending',
      timestamp: serverTimestamp()
    });
    setDepositAmount('');
    setUtr('');
    alert('Deposit request submitted! Admin will verify soon.');
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawAmount || Number(withdrawAmount) > profile.balance) {
      alert('Invalid amount or insufficient balance');
      return;
    }
    if (!profile.bankDetails?.accountNumber) {
      alert('Please add bank details first');
      setActiveTab('bank');
      return;
    }
    await addDoc(collection(db, 'withdrawals'), {
      uid: profile.uid,
      amount: Number(withdrawAmount),
      status: 'pending',
      bankDetails: profile.bankDetails,
      timestamp: serverTimestamp()
    });
    setWithdrawAmount('');
    alert('Withdrawal request submitted!');
  };

  const updateBankDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateDoc(doc(db, 'users', profile.uid), {
      bankDetails: bankForm
    });
    alert('Bank details updated!');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Sidebar Navigation */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 bg-zinc-800 rounded-full flex items-center justify-center text-zinc-400">
              <Landmark size={24} />
            </div>
            <div>
              <h2 className="font-bold text-lg">My Wallet</h2>
              <p className="text-zinc-500 text-sm">{profile.email}</p>
            </div>
          </div>
          
          <div className="space-y-2">
            {[
              { id: 'deposit', label: 'Deposit Funds', icon: Plus },
              { id: 'withdraw', label: 'Withdraw Funds', icon: ArrowUpRight },
              { id: 'history', label: 'Transaction History', icon: History },
              { id: 'bank', label: 'Bank Account', icon: CreditCard },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === tab.id ? 'bg-emerald-500 text-black font-bold' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
              >
                <tab.icon size={20} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-6">
          <h3 className="text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4">Account Status</h3>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Verification</span>
            <span className="text-emerald-400 flex items-center gap-1 text-sm font-bold">
              <CheckCircle2 size={14} /> Verified
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="lg:col-span-2">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-xl min-h-[500px]">
          {activeTab === 'deposit' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-bold">Deposit Funds</h2>
                <div className="px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-xs font-bold">Instant Approval</div>
              </div>

              {settings?.upiId ? (
                <div className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-6 text-center">
                  <p className="text-zinc-400 text-sm mb-4">Scan QR or use UPI ID to pay</p>
                  {settings.qrCodeUrl && (
                    <div className="bg-white p-4 rounded-xl inline-block mb-4 shadow-lg">
                      <img src={settings.qrCodeUrl} alt="QR Code" className="w-40 h-40" />
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-2 bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                    <span className="text-emerald-400 font-mono font-bold">{settings.upiId}</span>
                  </div>
                </div>
              ) : (
                <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 p-4 rounded-xl text-sm">
                  Admin has not set payment details yet. Please check back later.
                </div>
              )}

              <form onSubmit={handleDeposit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Amount (₹)</label>
                  <input
                    type="number"
                    required
                    min="100"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-emerald-500/50 outline-none"
                    placeholder="Min ₹100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">UTR / Transaction ID</label>
                  <input
                    type="text"
                    required
                    value={utr}
                    onChange={(e) => setUtr(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-emerald-500/50 outline-none"
                    placeholder="Enter 12-digit UTR"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
                >
                  Submit Deposit Request
                </button>
              </form>
            </div>
          )}

          {activeTab === 'withdraw' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">Withdraw Funds</h2>
              
              <div className="bg-zinc-800/50 p-4 rounded-xl flex justify-between items-center border border-zinc-700">
                <span className="text-zinc-400">Available Balance</span>
                <span className="text-xl font-bold text-emerald-400">₹{profile.balance.toLocaleString()}</span>
              </div>

              <form onSubmit={handleWithdraw} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Amount to Withdraw (₹)</label>
                  <input
                    type="number"
                    required
                    min="500"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-emerald-500/50 outline-none"
                    placeholder="Min ₹500"
                  />
                </div>
                
                {profile.bankDetails?.accountNumber ? (
                  <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                    <p className="text-xs text-zinc-500 uppercase font-bold mb-2">Withdraw to:</p>
                    <p className="font-bold">{profile.bankDetails.name}</p>
                    <p className="text-sm text-zinc-400">{profile.bankDetails.accountNumber} ({profile.bankDetails.ifsc})</p>
                  </div>
                ) : (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm">
                    Please add your bank details in the "Bank Account" tab first.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!profile.bankDetails?.accountNumber}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                >
                  Request Withdrawal
                </button>
              </form>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">Transaction History</h2>
              
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Recent Deposits</h3>
                {deposits.length === 0 ? (
                  <p className="text-zinc-600 text-sm italic">No deposits found</p>
                ) : (
                  deposits.map(d => (
                    <div key={d.id} className="bg-zinc-800/30 p-4 rounded-xl border border-zinc-800 flex justify-between items-center">
                      <div>
                        <p className="font-bold">₹{d.amount}</p>
                        <p className="text-xs text-zinc-500">UTR: {d.utr}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {d.status === 'approved' && <span className="text-emerald-400 flex items-center gap-1 text-sm font-bold"><CheckCircle2 size={14} /> Approved</span>}
                        {d.status === 'pending' && <span className="text-amber-400 flex items-center gap-1 text-sm font-bold"><Clock size={14} /> Pending</span>}
                        {d.status === 'rejected' && <span className="text-red-400 flex items-center gap-1 text-sm font-bold"><XCircle size={14} /> Rejected</span>}
                      </div>
                    </div>
                  ))
                )}

                <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mt-8">Recent Withdrawals</h3>
                {withdrawals.length === 0 ? (
                  <p className="text-zinc-600 text-sm italic">No withdrawals found</p>
                ) : (
                  withdrawals.map(w => (
                    <div key={w.id} className="bg-zinc-800/30 p-4 rounded-xl border border-zinc-800 flex justify-between items-center">
                      <div>
                        <p className="font-bold">₹{w.amount}</p>
                        <p className="text-xs text-zinc-500">{new Date(w.timestamp?.toDate()).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {w.status === 'approved' && <span className="text-emerald-400 flex items-center gap-1 text-sm font-bold"><CheckCircle2 size={14} /> Approved</span>}
                        {w.status === 'pending' && <span className="text-amber-400 flex items-center gap-1 text-sm font-bold"><Clock size={14} /> Pending</span>}
                        {w.status === 'rejected' && <span className="text-red-400 flex items-center gap-1 text-sm font-bold"><XCircle size={14} /> Rejected</span>}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'bank' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">Bank Account Details</h2>
              <p className="text-zinc-400 text-sm">Ensure your bank details are correct for smooth withdrawals.</p>

              <form onSubmit={updateBankDetails} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Account Holder Name</label>
                  <input
                    type="text"
                    required
                    value={bankForm.name}
                    onChange={(e) => setBankForm({...bankForm, name: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-emerald-500/50 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Account Number</label>
                  <input
                    type="text"
                    required
                    value={bankForm.accountNumber}
                    onChange={(e) => setBankForm({...bankForm, accountNumber: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-emerald-500/50 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">IFSC Code</label>
                  <input
                    type="text"
                    required
                    value={bankForm.ifsc}
                    onChange={(e) => setBankForm({...bankForm, ifsc: e.target.value})}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-emerald-500/50 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
                >
                  Save Bank Details
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
