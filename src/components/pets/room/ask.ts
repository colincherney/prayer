// A note left for the Me tab by another page: "open the room for decorating when you are shown again".
// The shop leaves it when somebody presses "Put it in your room".

let waiting = false;

export function askToDecorate() {
  waiting = true;
}

/** True once for each ask. */
export function takeDecorateAsk(): boolean {
  const was = waiting;
  waiting = false;
  return was;
}
