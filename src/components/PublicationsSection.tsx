import { Fragment, type CSSProperties } from "react";
import { resolveUrl } from "../lib/asset";
import { authorName, isLeadAuthor } from "../lib/publication";
import type {
  Publication,
  PublicationMedia,
  PublicationResourceLabel,
} from "../types/site";
import { ExternalLink } from "./ExternalLink";

interface PublicationsSectionProps {
  items: Publication[];
  highlightedAuthor: string;
  mode?: "selected" | "preprints" | "all";
  compact?: boolean;
  scholarUrl?: string;
}

const primaryLinkOrder: Record<PublicationResourceLabel, number> = {
  Project: 0,
  Paper: 1,
  Code: 2,
  Data: 3,
  Model: 4,
};

const authorNoteOrder = ["* Equal contribution", "† Corresponding author"];

function orderedPublicationLinks(links: Publication["links"]) {
  return links
    .map((link, index) => ({ link, index }))
    .sort((left, right) => {
      const leftPriority = primaryLinkOrder[left.link.label];
      const rightPriority = primaryLinkOrder[right.link.label];

      return leftPriority - rightPriority || left.index - right.index;
    })
    .map(({ link }) => link);
}

function mediaPresentation(media: PublicationMedia): {
  className: string;
  style: CSSProperties;
} {
  const fit = media.fit ?? (media.type === "video" ? "cover" : "contain");

  return {
    className: `paper-media paper-media--${fit}`,
    style: {
      objectFit: fit,
      objectPosition: media.position ?? "center",
      transform: media.scale && media.scale !== 1 ? `scale(${media.scale})` : undefined,
    },
  };
}

function PublicationPreview({ publication }: { publication: Publication }) {
  if (!publication.media) {
    return (
      <div
        className="paper-placeholder"
        aria-label={`${publication.title} preview status`}
      >
        <span className="paper-placeholder-year">{publication.year}</span>
        <small>{publication.mediaStatus ?? "Preview forthcoming"}</small>
      </div>
    );
  }

  const presentation = mediaPresentation(publication.media);

  if (publication.media.type === "video") {
    return (
      <video
        className={presentation.className}
        style={presentation.style}
        src={resolveUrl(publication.media.src)}
        aria-label={publication.media.alt}
        autoPlay
        muted
        loop
        playsInline
      />
    );
  }

  if (publication.media.crop) {
    const { x, y, width, height, imageWidth } = publication.media.crop;

    return (
      <div
        className="paper-media-crop"
        style={{
          aspectRatio: width / height,
          "--paper-crop-ratio": width / height,
        } as CSSProperties}
      >
        <img
          className="paper-media-crop-image"
          style={{
            width: `${(imageWidth / width) * 100}%`,
            left: `${(-x / width) * 100}%`,
            top: `${(-y / height) * 100}%`,
          }}
          src={resolveUrl(publication.media.src)}
          alt={publication.media.alt}
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <img
      className={presentation.className}
      style={presentation.style}
      src={resolveUrl(publication.media.src)}
      alt={publication.media.alt}
      loading="lazy"
    />
  );
}

function PublicationAward({ award }: { award: string }) {
  const isHighlight = award.toLowerCase().includes("highlight");
  const kind = isHighlight ? "highlight" : "esi";
  const icon = isHighlight ? "★" : "↗";

  return (
    <span className={`paper-award-badge paper-award-badge--${kind}`}>
      <span className="paper-award-icon" aria-hidden="true">
        {icon}
      </span>
      <span>{award}</span>
    </span>
  );
}

function AuthorList({ authors, highlightedAuthor }: { authors: string[]; highlightedAuthor: string }) {
  return (
    <p className="paper-authors">
      {authors.map((author, index) => (
        <Fragment key={`${author}-${index}`}>
          {authorName(author) === highlightedAuthor ? (
            <strong>{author}</strong>
          ) : (
            author
          )}
          {index < authors.length - 1 ? ", " : "."}
        </Fragment>
      ))}
    </p>
  );
}

function PublicationEntry({
  publication,
  highlightedAuthor,
}: {
  publication: Publication;
  highlightedAuthor: string;
}) {
  return (
    <article
      className={`publication${isLeadAuthor(publication, highlightedAuthor) ? " publication--lead-author" : ""}`}
    >
      <div className="paper-preview">
        <div
          className={`paper-media-frame${publication.media?.crop ? " paper-media-frame--crop" : ""}`}
        >
          <PublicationPreview publication={publication} />
        </div>
        <span className="paper-venue-badge">{publication.venueShort}</span>
        {publication.award ? <PublicationAward award={publication.award} /> : null}
      </div>

      <div className="paper-content">
        <h3>{publication.title}</h3>
        <AuthorList authors={publication.authors} highlightedAuthor={highlightedAuthor} />
        <p className="paper-venue">
          {publication.venue} (<strong>{publication.venueShort}</strong>), {publication.year}.
          {publication.award ? <em> {publication.award}</em> : null}
        </p>
        {publication.links.length > 0 ? (
          <div className="paper-links" aria-label={`${publication.title} links`}>
            {orderedPublicationLinks(publication.links).map((link) => (
              <ExternalLink key={link.label} href={link.url}>
                [{link.label}]
              </ExternalLink>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function PublicationsSection({
  items,
  highlightedAuthor,
  mode = "all",
  compact = false,
  scholarUrl,
}: PublicationsSectionProps) {
  const visibleItems = items.filter((item) => {
    if (mode === "preprints") return item.publicationType === "preprint";
    if (mode === "selected") return item.selected && item.publicationType !== "preprint";
    return true;
  });
  const showAllPublications = mode === "selected" && items.some((item) => !item.selected);
  const preprints = visibleItems.filter((item) => item.publicationType === "preprint");
  const publications = visibleItems.filter((item) => item.publicationType !== "preprint");
  const groups =
    mode === "all" && preprints.length > 0
      ? [
          { title: "Preprints", items: preprints },
          { title: "Peer-reviewed Publications", items: publications },
        ]
      : [{ title: "", items: visibleItems }];
  const authorNotes = Array.from(
    new Set(
      visibleItems.flatMap((item) =>
        item.authorNote
          ? item.authorNote.split(/\s*·\s*/u).filter(Boolean)
          : [],
      ),
    ),
  ).sort((left, right) => {
    const leftOrder = authorNoteOrder.indexOf(left);
    const rightOrder = authorNoteOrder.indexOf(right);

    return (
      (leftOrder === -1 ? authorNoteOrder.length : leftOrder) -
        (rightOrder === -1 ? authorNoteOrder.length : rightOrder) ||
      left.localeCompare(right)
    );
  });

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <section
      id={mode === "preprints" ? "preprints" : "publications"}
      className={`content-section section-anchor${compact ? " publications--compact" : ""}`}
    >
      <div className="section-heading-row">
        <div>
          <h2>{mode === "preprints" ? "Preprints" : mode === "selected" ? "Selected Publications" : "Publications"}</h2>
          {authorNotes.length > 0 ? (
            <p className="publication-legend">{authorNotes.join(" · ")}</p>
          ) : null}
        </div>

        {scholarUrl || showAllPublications ? (
          <div className="section-actions">
            {scholarUrl ? (
              <ExternalLink className="filter-button" href={scholarUrl}>
                Google Scholar
              </ExternalLink>
            ) : null}
            {showAllPublications ? (
              <a className="filter-button" href="#/publications">
                View all publications
              </a>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="publication-groups">
        {groups.map((group) => (
          <div className="publication-group" key={group.title || "selected"}>
            {group.title ? <h3 className="publication-group-title">{group.title}</h3> : null}
            <div className="publication-list">
              {group.items.map((publication) => (
                <PublicationEntry
                  publication={publication}
                  highlightedAuthor={highlightedAuthor}
                  key={`${publication.year}-${publication.title}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
