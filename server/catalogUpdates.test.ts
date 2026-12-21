import updates from "../data/catalogo-atualizacoes.json";
import { describe, expect, it } from "vitest";
import { latestPublishedVideo, mergePublishedEpisodes, mergePublishedSeries, publishedEpisodes, publishedSeries } from "./catalogUpdates";

describe("editorial catalog publication", () => {
  const november = publishedSeries.find(item => item.id === 'os-segredos-de-uma-vida-prospera-2026')!;
  const december = publishedSeries.find(item => item.id === "preparados-para-o-novo-2026")!;
  const episode = publishedEpisodes.find(item => item.youtubeVideoId === 'B0yqmluQ04E')!;

  it("publishes the confirmed episodes and highlights the newest series", () => {
    const old = { ...publishedSeries[0], id: "old-series", ordem: 9 };
    const series = mergePublishedSeries([old]);
    expect(series[0]).toMatchObject({ id: december.id, destaque: true });
    expect(series.find(item => item.id === old.id)?.destaque).toBe(false);
    expect(series.filter(item => item.destaque)).toHaveLength(1);
    expect(mergePublishedEpisodes([], november.id)).toContainEqual(episode);
    expect(mergePublishedEpisodes([], "old-series")).toEqual([]);
  });

  it("keeps the database episode URL and title when synchronization catches up", () => {
    const synchronized = { ...episode, id: "canonical-database-id", titulo: "Título atualizado no YouTube" };
    const result = mergePublishedEpisodes([synchronized], november.id);
    expect(result.filter(item => item.youtubeVideoId === episode.youtubeVideoId)).toEqual([synchronized]);
    const series = { ...december, descricao: null };
    expect(mergePublishedSeries([series]).filter(item => item.id === december.id)).toEqual([series]);
  });

  it("does not displace a newer featured series", () => {
    const newer = { ...december, id: "newer-series", ordem: 15 };
    const result = mergePublishedSeries([newer]);
    expect(result.find(item => item.id === newer.id)?.destaque).toBe(true);
    expect(result.filter(item => item.destaque)).toHaveLength(1);
  });

  it("keeps December in order when the feed still lists week two as the first episode", () => {
    const second = publishedEpisodes.find(item => item.youtubeVideoId === "cm_CV141DOc")!;
    const synced = { ...second, id: "database-id", ordem: 1, descricaoCurta: "Semana 1" };
    const episodes = mergePublishedEpisodes([synced], december.id);
    expect(episodes.map(item => item.ordem)).toEqual([1, 2, 3]);
    expect(episodes[1]).toMatchObject({ ...second, id: synced.id });
    expect(latestPublishedVideo({
      lastSyncAt: new Date(Date.parse(updates.updatedAt) + 1),
      lastVideoId: synced.youtubeVideoId,
    })).toBe("DS9dQvk0-YU");
  });

  it("allows a later successful synchronization to replace the new-video badge", () => {
    expect(latestPublishedVideo(null)).toBe("DS9dQvk0-YU");
    expect(latestPublishedVideo({ lastSyncAt: new Date(Date.parse(updates.updatedAt) - 1), lastVideoId: "older-video" })).toBe("DS9dQvk0-YU");
    expect(latestPublishedVideo({ lastSyncAt: new Date(Date.parse(updates.updatedAt) + 1), lastVideoId: "later-video" })).toBe("later-video");
  });
});
