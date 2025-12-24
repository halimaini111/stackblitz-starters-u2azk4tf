export async function GET() {
  return Response.json({
    source: "tiktok",
    status: "ok",
    message: "TikTok scraper placeholder working.",
    sampleData: [
      { name: "LED Galaxy Projector", views: 12000000 },
      { name: "Car Gel Cleaner", views: 8500000 },
      { name: "Cloud Slippers", views: 4200000 }
    ]
  });
}
