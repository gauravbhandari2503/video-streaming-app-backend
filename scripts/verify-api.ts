const verifyApi = async () => {
  try {
    // 1. List Videos
    console.log("Fetching video list...");
    const listRes = await fetch("http://localhost:3001/videos?page=1&limit=5");
    if (!listRes.ok) throw new Error(`List failed: ${listRes.statusText}`);

    const videos: any = await listRes.json();
    console.log(`Found ${videos.length} videos.`);

    if (videos.length === 0) {
      console.log("No videos found to verify details.");
      return;
    }

    // 2. Get Video Details
    const videoId = videos[0].id;
    console.log(`Fetching details for video ${videoId}...`);
    const detailRes = await fetch(`http://localhost:3001/videos/${videoId}`);
    if (!detailRes.ok)
      throw new Error(`Details failed: ${detailRes.statusText}`);

    const video: any = await detailRes.json();
    console.log("Video Details:");
    console.log(`- Title: ${video.title}`);
    console.log(`- URL: ${video.video_url}`);
    console.log(`- Views: ${video.views_count}`);
  } catch (error) {
    console.error("Verification failed:", error);
  }
};

verifyApi();
