import type { ReactNode } from 'react';

export enum Phase {
  FOOTAGE = 1,
  TOPIC = 2,
  LENGTH = 3,
  EMOTION = 4,
  NARRATOR = 5,
  OUTCOME = 6,
  CONFIRMATION = 7,
  SCRIPT = 8,
  ADDONS = 9,
  COMPLETE = 10,
}

export enum Sender {
  USER = 'user',
  BOT = 'bot',
}

export interface Message {
  id: string;
  sender: Sender;
  content: ReactNode;
}

export interface Option {
  name: string;
  reasoning: string;
  viralityScore: number;
  isRecommended?: boolean;
}

export interface ConversationState {
    step: Phase;
    visualType: string | null;
    topic: string | null;
    scriptLength: string | null;
    emotionalIntent: string | null;
    narratorStyle: string | null;
    finalImpact: string | null;
}
