import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register();
// React only enables act() warnings and flushing when this is set.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
