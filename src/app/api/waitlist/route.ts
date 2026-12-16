import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { WaitlistEntry } from '@/types/mining';

const DATA_DIR = path.join(process.cwd(), 'data');
const WAITLIST_FILE = path.join(DATA_DIR, 'waitlist.json');

async function readWaitlist(): Promise<WaitlistEntry[]> {
  try {
    const raw = await fs.readFile(WAITLIST_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeWaitlist(entries: WaitlistEntry[]): Promise<boolean> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(WAITLIST_FILE, JSON.stringify(entries, null, 2), 'utf-8');
    return true;
  } catch {
    return false;
  }
}

async function notifyExternalChannels(entry: WaitlistEntry, totalCount: number) {
  const webhookUrl = process.env.WAITLIST_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `⛏️ **Nouvelle inscription Pool Bêta (#${totalCount})**
• **Email :** ${entry.email}
• **Crypto :** ${entry.coin} (${entry.payoutMode})
• **Worker :** ${entry.workerName}
• **Matériel / Hashrate :** ${entry.hashrateNote || 'Non précisé'}`,
        }),
      });
    } catch (err) {
      console.error('Erreur webhook waitlist:', err);
    }
  }

  const resendKey = process.env.RESEND_API_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;
  if (resendKey && adminEmail) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'HashAtlas Pool <onboarding@resend.dev>',
          to: [adminEmail],
          subject: `[HashAtlas Bêta] Nouvelle inscription ${entry.coin} — ${entry.email}`,
          text: `Nouveau mineur inscrit :
Email : ${entry.email}
Pool : ${entry.coin} (${entry.payoutMode})
Worker : ${entry.workerName}
Matériel : ${entry.hashrateNote || 'Non précisé'}
Date : ${entry.createdAt}`,
        }),
      });
    } catch (err) {
      console.error('Erreur Resend waitlist:', err);
    }
  }
}

export async function GET(req: NextRequest) {
  const entries = await readWaitlist();
  const secret = req.nextUrl.searchParams.get('secret');
  const expectedSecret = process.env.ADMIN_SECRET;

  if (expectedSecret && secret === expectedSecret) {
    return NextResponse.json({
      count: entries.length,
      entries,
    });
  }

  return NextResponse.json({
    count: entries.length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const coin = String(body.coin || 'BTC').trim().toUpperCase().slice(0, 12);
    const payoutMode = body.payoutMode === 'SOLO' ? 'SOLO' : 'PPLNS';
    const workerName = String(body.workerName || 'rig-01')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 32) || 'rig-01';
    const hashrateNote = String(body.hashrateNote || '').trim().slice(0, 160);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { ok: false, error: 'Veuillez saisir une adresse email valide.' },
        { status: 400 }
      );
    }

    const entries = await readWaitlist();
    const existingIndex = entries.findIndex(
      (item) => item.email === email && item.coin === coin
    );

    const newEntry: WaitlistEntry = {
      id: existingIndex >= 0 ? entries[existingIndex].id : crypto.randomUUID(),
      email,
      coin,
      payoutMode,
      workerName,
      hashrateNote,
      createdAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      entries[existingIndex] = newEntry;
    } else {
      entries.push(newEntry);
    }

    const savedLocally = await writeWaitlist(entries);
    await notifyExternalChannels(newEntry, entries.length);

    return NextResponse.json({
      ok: true,
      updated: existingIndex >= 0,
      savedLocally,
      totalRegistered: entries.length,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Erreur serveur lors de l’enregistrement.' },
      { status: 500 }
    );
  }
}
