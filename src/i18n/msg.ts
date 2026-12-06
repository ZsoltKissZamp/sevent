// Messages the engine returns or throws. The engine stays language-free: it names a
// translation key and its parameters, the UI turns them into text.
import type { Key } from './hu';

export type Params = Record<string, string | number>;

export interface Msg {
  key: Key;
  params?: Params;
}

export const msg = (key: Key, params?: Params): Msg => ({ key, params });

export class MsgError extends Error {
  constructor(public readonly msg: Msg) {
    super(msg.key);
  }
}

export const fail = (key: Key, params?: Params): never => {
  throw new MsgError({ key, params });
};
