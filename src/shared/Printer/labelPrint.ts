const LabelTemplate = (customerLabel: string) => {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>POS Print</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      text-align: center;
      margin: 0;
      padding: 60px;
    }
    .name {
      font-size: 36px;
      font-weight: bold;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="name">${customerLabel}</div>
</body>
</html>
`;
};
export default LabelTemplate;
