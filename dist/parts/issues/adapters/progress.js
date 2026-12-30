/** Well under the 10 seconds the spec allows between lines, so one slow call (over 5 seconds, at times) still fits. */
const QUIET_MS = 2_000;
export function withProgress(call, clock, say) {
    let done = 0;
    let last = clock.now().getTime();
    return (...args) => {
        const now = clock.now().getTime();
        if (now - last >= QUIET_MS) {
            say(`still running: ${done} GitHub calls done`);
            last = now;
        }
        const result = call(...args);
        done++;
        return result;
    };
}
