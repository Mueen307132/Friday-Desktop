import React from 'react';
import CHANNELS from 'utils/Channels';

function LoginWithDifferentAccountButton() {
  const onClick = async () => {
    await window.app.removeAllStorage();
    window.app.ipcRenderer.sendMessage(CHANNELS.REFRESH, 3);
  };

  return (
    <button
      className="w-auto min-w-[20%] border rounded hover:bg-gray text-black font-bold py-2 px-4"
      onClick={onClick}
      type="button"
    >
      Login with Different Account
    </button>
  );
}

export default LoginWithDifferentAccountButton;
