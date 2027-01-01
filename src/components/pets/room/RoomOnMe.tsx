// The room's place on the Me tab: the window into it where the nook was, and the room itself when you step inside.

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { router } from '@/lib/nav';

import { InFront } from '../anim';
import type { Lighting, NookState } from '../nookData';
import type { PipStage } from '../PipLamb';
import type { PetId } from '../registry';
import { NOOK_H, NOOK_W } from '../NookScene';
import { RoomModal, RoomWindow } from './Room';
import { isMine, keepNook, openRoom } from './save';

type Props = {
  nook: NookState;
  userId?: string;
  owned: ReadonlySet<string>;
  /** The keepsakes that have been earned. */
  keepsakes: readonly string[];
  /** How wide the window's picture is. It keeps the old nook's proportions, which the arch is built for. */
  width: number;
  lighting: Lighting;
  petId: PetId;
  petName: string;
  stage: PipStage;
  offered: number;
  /** Somebody pressed "Make it yours": step inside and begin with decorating. */
  decorate: boolean;
  onClosed: (nook: NookState) => void;
};

/** After this the room covers the page, and the window behind it can go. */
const COVERED_MS = 450;

export function RoomOnMe({ nook, userId, owned, keepsakes, width, lighting, petId, petName, stage, offered, decorate, onClosed }: Props) {
  const height = width * (NOOK_H / NOOK_W);
  const [inside, setInside] = useState(false);
  const [covered, setCovered] = useState(false);
  const open = inside || decorate;
  const room = useMemo(() => openRoom(nook, userId), [nook, userId]);
  const has = useMemo(() => {
    const earned = new Set(keepsakes);
    return (key: string) => isMine(key, owned, earned);
  }, [owned, keepsakes]);
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setCovered(true), COVERED_MS);
    return () => clearTimeout(timer);
  }, [open]);
  const save = useCallback((next: NookState) => keepNook(next, userId), [userId]);
  const enter = useCallback(() => setInside(true), []);
  const leave = (next: NookState) => {
    setInside(false);
    setCovered(false);
    onClosed(next);
  };
  const common = { nook, room, has, lighting, petId, stage, offered };
  return (
    <>
      {covered && open ? <View style={{ width, height }} /> : <RoomWindow {...common} width={width} height={height} onOpen={enter} />}
      <InFront on={open}>
        {open ? (
          <RoomModal {...common} petName={petName} owned={owned} keepsakes={keepsakes} decorate={decorate} onSave={save} onClose={leave} onStore={() => router.push('/store')} />
        ) : null}
      </InFront>
    </>
  );
}
