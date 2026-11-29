import { Link } from "capsomer/react/link";
import { Icon, iconDocument, iconHeadphones } from "capsomer/react/icons";
import { formatDate, timecode } from "capsomer/behavior/time";
import { PlayTrackButton } from "capsomer/react/player";
import type { Post } from "~/db/schema";
import type { PlayerTrack } from "~/lib/types";
import { TagLinks } from "./ArticleCard";

// A listing card on Capsomer's card: the title is a stretched link to the post, the lead is a play button (the
// episode's track in `queue`) or a read icon, and the tags are their own links. `heading` is h2 right under a page's
// h1, h3 under a section's h2.
export function PostCard({
  post,
  queue,
  heading: Heading = "h3",
}: {
  post: Post;
  queue?: PlayerTrack[];
  heading?: "h2" | "h3";
}) {
  const isEpisode = post.kind === "episode";
  const track = queue?.find((t) => t.id === post.id);
  const tags = (post.tags ?? []).slice(0, 4);
  return (
    <article className="cap-card gm-post-card">
      <span className="cap-card-lead">
        {isEpisode && track ? (
          <PlayTrackButton track={track} queue={queue} />
        ) : (
          <span className="gm-post-card-icon">
            <Icon d={iconDocument} />
          </span>
        )}
      </span>
      <header>
        <div className="gm-post-card-meta">
          <span className="gm-post-card-kind">
            <Icon d={isEpisode ? iconHeadphones : iconDocument} />
            <span className="cap-sr-only">{isEpisode ? "Episode" : "Article"}</span>
          </span>
          {isEpisode && post.episodeNumber ? <span>#{post.episodeNumber}</span> : null}
          {post.publishedAt ? <span>{formatDate(post.publishedAt)}</span> : null}
          {isEpisode && post.audioDuration ? (
            <span className="gm-num">{timecode(post.audioDuration * 1000)}</span>
          ) : null}
          {post.readingTime ? <span className="gm-num">{post.readingTime} min read</span> : null}
        </div>
        <Heading className="gm-post-card-title">
          <Link to={`/${post.slug}`} className="cap-card-link gm-post-card-link">
            {post.title}
          </Link>
        </Heading>
      </header>
      {post.excerpt ? <p className="gm-post-card-excerpt">{post.excerpt}</p> : null}
      {tags.length ? (
        <footer className="gm-post-card-foot">
          <TagLinks tags={tags} className="gm-tags" />
        </footer>
      ) : null}
    </article>
  );
}
