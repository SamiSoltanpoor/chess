export const composers = ["بتهوون", "موتسارت", "چایکوفسکی", "برامس"];
const searches = ["Beethoven", "Mozart", "Tchaikovsky", "Brahms"];
export function tracksFrom(pages, composer) {
  return pages
    .flatMap((page) => {
      const info = page.imageinfo?.[0];
      if (
        !info?.url?.startsWith("https://upload.wikimedia.org/") ||
        !/\.(ogg|oga|mp3|flac)$/i.test(info.url)
      )
        return [];
      const title = page.title.replace(/^File:/, "").replace(/\.[^.]+$/, "");
      const meta = info.extmetadata;
      const description = [
        title,
        meta?.ImageDescription?.value,
        meta?.Artist?.value,
      ].join(" ");
      if (
        !description.toLowerCase().includes(searches[composer].toLowerCase()) ||
        !/(symphon|sinfon|symphonien)/i.test(title) ||
        !/(orchest|philharm|musopen|toscanini|furtw.ngler|stereo.*live)/i.test(
          description,
        ) ||
        /\b(midi|synthesized|synthetic|musescore|piano solo|excerpt|sample|snippet)\b/i.test(
          description,
        )
      )
        return [];
      return [
        {
          title,
          url: info.url,
          source:
            "https://commons.wikimedia.org/wiki/" +
            encodeURIComponent(page.title),
          license: meta?.LicenseShortName?.value || "",
        },
      ];
    })
    .sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }));
}
export async function concert(composer, signal) {
  const params = new URLSearchParams({
    origin: "*",
    format: "json",
    formatversion: 2,
    action: "query",
    generator: "search",
    gsrnamespace: 6,
    gsrlimit: 50,
    gsrsearch: searches[composer] + " symphony orchestra filetype:audio",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiextmetadatafilter: "ImageDescription|Artist|LicenseShortName",
  });
  const response = await fetch(
    "https://commons.wikimedia.org/w/api.php?" + params,
    { signal },
  );
  if (!response.ok) throw Error("Commons unavailable");
  const data = await response.json();
  const tracks = tracksFrom(data.query?.pages || [], composer);
  if (!tracks.length) throw Error("No matching performances");
  return tracks;
}
