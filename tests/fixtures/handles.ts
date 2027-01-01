// Hands a test whatever a screen would get for a name, so that it can put something else there: a phone with no room
// left, an app that is put away. (tests/games-badluck.test.cjs)
declare const require: (name: string) => unknown;
export const get = (name: string): unknown => require(name);
