import { useRef } from 'react';

/** The button that chooses a profile photo: `as` draws it, with everything else it is given. */
export function AvatarPicker({ as: Trigger = 'button', onChoose, ...button }) {
  const input = useRef(null);
  function onChange(event) {
    const [file] = event.target.files;
    event.target.value = ''; // choosing the same photo again should work
    if (file) onChoose(file);
  }
  return (
    <>
      <input ref={input} type="file" accept="image/*" hidden aria-label="Profile photo" onChange={onChange} />
      <Trigger type="button" onClick={() => input.current.click()} {...button} />
    </>
  );
}
