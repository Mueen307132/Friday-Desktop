import moment from 'moment';

export const ConvertUTCTimeToLocal = (
  time: string | undefined,
  isDateString?: boolean,
) => {
  if (!time) return time;

  let utcMoment;

  if (isDateString) {
    // time is a full UTC date string, like "2025-11-22T03:55:00Z"
    utcMoment = moment.utc(time);
  } else {
    const today = moment().format('YYYY-MM-DD');
    utcMoment = moment.utc(`${today} ${time}`, 'YYYY-MM-DD hh:mm A');
  }

  // convert to local time
  const localMoment = utcMoment.local();

  // return formatted local time
  return localMoment.format('h:mm A');
};

export const ConvertDateTimeToUTC = (dateTime: string) => {
  // Specify the local time and its format
  const localTime = dateTime; // Adjust this to your desired local time
  const localFormat = 'YYYY-MM-DD HH:mm:ss'; // Adjust this format to match your input

  // Create a moment object from the local time and format
  const localMoment = moment(localTime, localFormat);

  // Convert the local time to UTC time
  const utcMoment = localMoment.utc();

  const utcTime = utcMoment.format();
  return utcTime;
};

export const StringToPhoneNumberMask = (phone: string) => {
  const maskedNumber = phone.match(/(\d{3})(\d{3})(\d{4})/) as RegExpMatchArray;
  const phoneNumber = `(${maskedNumber[1]}) ${maskedNumber[2]}-${maskedNumber[3]}`;
  return phoneNumber;
};
