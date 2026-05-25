import app from './app';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.listen(PORT, () => {
  console.log(`RESTCountries API running on http://localhost:${PORT}/v3.1`);
});
