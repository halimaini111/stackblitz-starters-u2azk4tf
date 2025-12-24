export async function GET() {
  return Response.json({
    status: "ok",
    service: "VIRAL.INTEL.AI",
    message: "API is alive and ready."
  });
}
