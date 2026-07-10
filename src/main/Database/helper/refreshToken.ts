import getMAC from 'getmac';
import { store } from '../../events/storageEvents';

const refreshToken = async () => {
  const uniqueIdentifier = await getMAC();
  const token = store.get('token');
  const tokens = await JSON.parse(token);
  const searchParams = new URLSearchParams();
  searchParams.append('grant_type', 'password');
  searchParams.append('username', 'test');
  searchParams.append('password', 'test');
  searchParams.append('mac_address', uniqueIdentifier);
  searchParams.append('client_id', 'Terminal_App');
  searchParams.append('client_secret', '1q2w3e*');
  searchParams.append('scope', 'openid CoreApp Order Terminal offline_access');
  searchParams.append('refresh_token', tokens?.refresh_token);
  searchParams.append('terminal_code', tokens?.terminalPin);
  const rawResponse = await fetch(
    //changeHere
    // `https://login.secure.fposclients.com/connect/token`,
    `https://auth.preprod.fridaypos.com/connect/token`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: searchParams.toString(),
    },
  );
  const content = await rawResponse.json();

  if (!content.error) {
    const tokenPayload = {
      access_token: content?.access_token,
      refresh_token: content?.refresh_token,
      terminalPin: tokens.terminalPin,
    };
    await store.set({
      key: 'token',
      value: JSON.stringify(tokenPayload),
    });
    return content?.access_token;
  }
  return '';
};

export default refreshToken;
