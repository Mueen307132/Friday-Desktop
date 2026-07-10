export const getCookedDataForEmployees = (dataArray: any[]) => {
  if (dataArray?.length) {
    dataArray?.sort((a, b) => a?.name?.localeCompare(b?.name));
    const groupedData: any = {};
    dataArray?.forEach((item) => {
      const firstLetter = item?.name?.charAt(0)?.toUpperCase();
      if (!groupedData[firstLetter]) {
        groupedData[firstLetter] = [];
      }
      groupedData[firstLetter]?.push(item);
    });
    const response = Object?.keys(groupedData ?? {})?.map((letter: string) => ({
      label: letter,
      data: groupedData[letter],
    }));
    return response;
  } else {
    return;
  }
};

export const getInitails = (name: string) => {
  const rgx = /(\p{L}{1})\p{L}+/gu;

  const initials = [...name.matchAll(rgx)] || [];

  return (
    (initials.shift()?.[1] || '') + (initials.pop()?.[1] || '')
  ).toUpperCase();
};
