import React, { useState } from 'react';
import { db } from '../firebase';
import { doc, updateDoc, increment } from 'firebase/firestore';
import { UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Coins, RotateCcw, Play, Trophy } from 'lucide-react';

export default function Games({ profile }: { profile: UserProfile }) {
  const [activeGame, setActiveGame] = useState<'slots' | 'roulette' | null>(null);

  return (
    <div className="space-y-8">
      {!activeGame ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <GameCard 
            title="Royal Slots" 
            description="Spin the reels and win up to 100x your bet!" 
            icon="🎰" 
            color="from-amber-500 to-orange-600"
            onClick={() => setActiveGame('slots')}
          />
          <GameCard 
            title="Neon Roulette" 
            description="Classic roulette with a modern neon twist." 
            icon="🎡" 
            color="from-emerald-500 to-teal-600"
            onClick={() => setActiveGame('roulette')}
          />
        </div>
      ) : (
        <div>
          <button 
            onClick={() => setActiveGame(null)}
            className="mb-6 text-zinc-400 hover:text-white flex items-center gap-2 transition-colors"
          >
            <RotateCcw size={18} /> Back to Lobby
          </button>
          {activeGame === 'slots' && <SlotsGame profile={profile} />}
          {activeGame === 'roulette' && <RouletteGame profile={profile} />}
        </div>
      )}
    </div>
  );
}

function GameCard({ title, description, icon, color, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className={`relative overflow-hidden group p-8 rounded-3xl text-left transition-all hover:scale-[1.02] active:scale-[0.98] shadow-2xl`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-10 group-hover:opacity-20 transition-opacity`} />
      <div className="relative z-10">
        <span className="text-5xl mb-4 block">{icon}</span>
        <h3 className="text-2xl font-bold mb-2">{title}</h3>
        <p className="text-zinc-400 text-sm">{description}</p>
        <div className="mt-6 inline-flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full text-sm font-bold backdrop-blur-md">
          Play Now <Play size={14} fill="currentColor" />
        </div>
      </div>
    </button>
  );
}

function SlotsGame({ profile }: { profile: UserProfile }) {
  const [reels, setReels] = useState(['🍒', '🍋', '🔔']);
  const [spinning, setSpinning] = useState(false);
  const [bet, setBet] = useState(10);
  const [result, setResult] = useState<string | null>(null);

  const symbols = ['🍒', '🍋', '🔔', '💎', '7️⃣'];

  const spin = async () => {
    if (profile.balance < bet) {
      alert('Insufficient balance');
      return;
    }

    setSpinning(true);
    setResult(null);
    
    // Deduct bet
    await updateDoc(doc(db, 'users', profile.uid), { balance: increment(-bet) });

    const spinInterval = setInterval(() => {
      setReels([
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)]
      ]);
    }, 100);

    setTimeout(async () => {
      clearInterval(spinInterval);
      const finalReels = [
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)]
      ];
      setReels(finalReels);
      setSpinning(false);

      // Check win
      if (finalReels[0] === finalReels[1] && finalReels[1] === finalReels[2]) {
        const winAmount = bet * 10;
        setResult(`JACKPOT! You won ₹${winAmount}`);
        await updateDoc(doc(db, 'users', profile.uid), { balance: increment(winAmount) });
      } else if (finalReels[0] === finalReels[1] || finalReels[1] === finalReels[2] || finalReels[0] === finalReels[2]) {
        const winAmount = Math.floor(bet * 1.5);
        setResult(`Nice! You won ₹${winAmount}`);
        await updateDoc(doc(db, 'users', profile.uid), { balance: increment(winAmount) });
      } else {
        setResult('Better luck next time!');
      }
    }, 2000);
  };

  return (
    <div className="max-w-xl mx-auto bg-zinc-900 border border-zinc-800 rounded-3xl p-8 text-center shadow-2xl">
      <h2 className="text-3xl font-bold mb-8 text-amber-500">Royal Slots</h2>
      
      <div className="flex justify-center gap-4 mb-12">
        {reels.map((symbol, i) => (
          <motion.div 
            key={i}
            animate={spinning ? { y: [0, -20, 0] } : {}}
            transition={{ repeat: Infinity, duration: 0.1 }}
            className="w-24 h-32 bg-zinc-950 border-2 border-zinc-800 rounded-2xl flex items-center justify-center text-5xl shadow-inner"
          >
            {symbol}
          </motion.div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-4 mb-8">
        <button onClick={() => setBet(Math.max(10, bet - 10))} className="p-2 bg-zinc-800 rounded-lg">-</button>
        <div className="bg-zinc-950 px-6 py-2 rounded-xl border border-zinc-800">
          <span className="text-xs text-zinc-500 block uppercase font-bold">Bet Amount</span>
          <span className="text-xl font-bold">₹{bet}</span>
        </div>
        <button onClick={() => setBet(bet + 10)} className="p-2 bg-zinc-800 rounded-lg">+</button>
      </div>

      <button
        onClick={spin}
        disabled={spinning}
        className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-black font-black text-xl py-5 rounded-2xl shadow-xl shadow-orange-500/20 disabled:opacity-50 transition-all hover:scale-[1.02]"
      >
        {spinning ? 'SPINNING...' : 'SPIN NOW'}
      </button>

      <AnimatePresence>
        {result && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-6 p-4 rounded-xl font-bold ${result.includes('won') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-zinc-800 text-zinc-400'}`}
          >
            {result}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RouletteGame({ profile }: { profile: UserProfile }) {
  const [bet, setBet] = useState(10);
  const [selectedColor, setSelectedColor] = useState<'red' | 'black' | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const play = async () => {
    if (!selectedColor) {
      alert('Select a color first');
      return;
    }
    if (profile.balance < bet) {
      alert('Insufficient balance');
      return;
    }

    setSpinning(true);
    setResult(null);
    await updateDoc(doc(db, 'users', profile.uid), { balance: increment(-bet) });

    setTimeout(async () => {
      const isRed = Math.random() > 0.5;
      const win = (isRed && selectedColor === 'red') || (!isRed && selectedColor === 'black');
      
      setSpinning(false);
      if (win) {
        const winAmount = bet * 2;
        setResult(`WIN! The ball landed on ${isRed ? 'RED' : 'BLACK'}. You won ₹${winAmount}`);
        await updateDoc(doc(db, 'users', profile.uid), { balance: increment(winAmount) });
      } else {
        setResult(`LOSE! The ball landed on ${isRed ? 'RED' : 'BLACK'}.`);
      }
    }, 2000);
  };

  return (
    <div className="max-w-xl mx-auto bg-zinc-900 border border-zinc-800 rounded-3xl p-8 text-center shadow-2xl">
      <h2 className="text-3xl font-bold mb-8 text-emerald-500">Neon Roulette</h2>

      <div className="flex justify-center gap-4 mb-12">
        <button 
          onClick={() => setSelectedColor('red')}
          className={`w-32 h-32 rounded-full border-4 transition-all flex flex-col items-center justify-center gap-2 ${selectedColor === 'red' ? 'border-white bg-red-600 scale-110 shadow-xl shadow-red-600/50' : 'border-red-600/30 bg-red-600/10 text-red-500 hover:bg-red-600/20'}`}
        >
          <div className="w-4 h-4 bg-white rounded-full" />
          <span className="font-bold">RED</span>
        </button>
        <button 
          onClick={() => setSelectedColor('black')}
          className={`w-32 h-32 rounded-full border-4 transition-all flex flex-col items-center justify-center gap-2 ${selectedColor === 'black' ? 'border-white bg-zinc-950 scale-110 shadow-xl shadow-black/50' : 'border-zinc-800 bg-zinc-950/50 text-zinc-500 hover:bg-zinc-950'}`}
        >
          <div className="w-4 h-4 bg-white rounded-full" />
          <span className="font-bold">BLACK</span>
        </button>
      </div>

      <div className="flex items-center justify-center gap-4 mb-8">
        <button onClick={() => setBet(Math.max(10, bet - 10))} className="p-2 bg-zinc-800 rounded-lg">-</button>
        <div className="bg-zinc-950 px-6 py-2 rounded-xl border border-zinc-800">
          <span className="text-xs text-zinc-500 block uppercase font-bold">Bet Amount</span>
          <span className="text-xl font-bold">₹{bet}</span>
        </div>
        <button onClick={() => setBet(bet + 10)} className="p-2 bg-zinc-800 rounded-lg">+</button>
      </div>

      <button
        onClick={play}
        disabled={spinning || !selectedColor}
        className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xl py-5 rounded-2xl shadow-xl shadow-emerald-500/20 disabled:opacity-50 transition-all"
      >
        {spinning ? 'WHEEL SPINNING...' : 'PLACE BET'}
      </button>

      {result && (
        <div className={`mt-6 p-4 rounded-xl font-bold ${result.includes('WIN') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
          {result}
        </div>
      )}
    </div>
  );
}
