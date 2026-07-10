import bonjour from 'bonjour';

const discoverServer = () => {
  const bonjourService = bonjour();

  bonjourService.find({ type: 'http' }, (service) => {
    if (service.name === 'master-pos') {
      console.log(`Found master device: ${service.host}:${service.port}`);
      const masterApiUrl = `http://${service.host}:${service.port}`;
      console.log(`Access the API at: ${masterApiUrl}`);
    }
  });
};

// Call this function when the renderer initializes
export default discoverServer;
