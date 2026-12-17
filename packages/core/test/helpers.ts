export interface Press {
  key: string;
  code?: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  meta?: boolean;
  altGraph?: boolean;
  repeat?: boolean;
  composing?: boolean;
  target?: unknown;
  timeStamp?: number;
}

let clock = 0;

/** A minimal stand-in for a browser KeyboardEvent. */
export function keyEvent(p: Press) {
  clock += 10;
  let prevented = false;
  return {
    type: "keydown",
    key: p.key,
    code: p.code ?? "",
    ctrlKey: !!p.ctrl,
    altKey: !!p.alt,
    shiftKey: !!p.shift,
    metaKey: !!p.meta,
    repeat: !!p.repeat,
    isComposing: !!p.composing,
    keyCode: p.composing ? 229 : 0,
    timeStamp: p.timeStamp ?? clock,
    target: p.target ?? null,
    get defaultPrevented() {
      return prevented;
    },
    preventDefault() {
      prevented = true;
    },
    getModifierState: (k: string) => k === "AltGraph" && !!p.altGraph,
  } as unknown as KeyboardEvent;
}
