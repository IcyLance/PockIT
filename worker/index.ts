export default {
  async fetch(request: Request): Promise<Response> {
    return new Response("Pockit Worker is running!", {
      status: 200,
      headers: {
        "Content-Type": "text/plain",
      },
    });
  },
};