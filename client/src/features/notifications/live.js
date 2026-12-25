/**
 * Listens for news while the app is on the screen. `onNews` gets { type, reason, title, url, priority }; `onReturn` is
 * for what was missed while the connection was gone. Answers a function that stops it.
 */
export function listen({ onNews, onReturn }) {
  let socket;
  let isOver = false;
  let wasConnected = false;
  /** Nobody looks at a hidden tab: push messages are for that, and the server has fewer connections to keep. */
  const follow = () => (document.hidden ? socket?.disconnect() : socket?.connect());

  import('socket.io-client').then(
    ({ io }) => {
      if (isOver) return;
      socket = io({ path: '/api/socket.io', addTrailingSlash: false, autoConnect: false });
      socket.on('news', onNews);
      socket.on('connect', () => {
        if (wasConnected) onReturn();
        wasConnected = true;
      });
      follow();
    },
    () => {}, // offline: useUnread still asks now and then
  );
  document.addEventListener('visibilitychange', follow);
  return () => {
    isOver = true;
    document.removeEventListener('visibilitychange', follow);
    socket?.disconnect();
  };
}
