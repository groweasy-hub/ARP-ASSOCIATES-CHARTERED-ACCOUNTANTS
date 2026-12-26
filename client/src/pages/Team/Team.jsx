import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLinkedinIn } from "@fortawesome/free-brands-svg-icons";

import {
  locationIcon,
  officeTeams,
  partners,
  teamStats,
} from "../../data/details";
import { apiBase } from "../../apiBase";
import {
  Avatar,
  DottedDecor,
  HeroContent,
  HeroDescription,
  HeroSubtitle,
  HeroTitle,
  LinkedInLink,
  MemberItem,
  MemberNote,
  PartnerAvatar,
  PartnerAvatarImage,
  PartnerCard,
  PartnerGrid,
  SectionHeader,
  SectionIntro,
  SectionTitle,
  StatCard,
  StatsPanel,
  TeamCard,
  TeamCardHeader,
  TeamGrid,
  TeamHero,
  TeamPage,
} from "./Team.styles";

// The Hyderabad Team comes from the Employees list in the admin panel, so adding,
// editing, deactivating or deleting an employee there updates this page.
// The Kolkata Team and the partners stay as written in data/details.js.
const LIVE_TEAM = "Hyderabad Team";
const TEAM_CACHE_KEY = "arp-team-hyderabad";

const readCachedTeam = () => {
  try {
    const list = JSON.parse(window.localStorage.getItem(TEAM_CACHE_KEY) || "null");
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
};

function useLiveTeam() {
  // Show the last list this browser saw straight away, then refresh it.
  const [members, setMembers] = useState(readCachedTeam);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${apiBase()}/public/team`, { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data) => {
        if (!Array.isArray(data?.members)) throw new Error("Unexpected reply");
        setMembers(data.members);
        setFailed(false);
        try {
          window.localStorage.setItem(TEAM_CACHE_KEY, JSON.stringify(data.members));
        } catch {
          /* storage full or blocked: the list still shows */
        }
      })
      .catch((error) => {
        if (error.name !== "AbortError") setFailed(true);
      });
    return () => controller.abort();
  }, []);

  return { members, failed };
}

function Team() {
  const live = useLiveTeam();
  const teams = officeTeams.map((team) => {
    if (team.name !== LIVE_TEAM) return team;
    // Server unreachable and nothing seen before: fall back to the written list.
    const members = live.members || (live.failed ? team.members : null);
    return { ...team, members };
  });

  return (
    <TeamPage aria-labelledby="team-title">
      <TeamHero>
        <DottedDecor $position="left" aria-hidden="true" />
        <DottedDecor $position="right" aria-hidden="true" />
        <HeroContent>
          <HeroTitle id="team-title">Qualified &amp; </HeroTitle>
          <HeroSubtitle>Experienced team</HeroSubtitle>
          <HeroDescription>
            Our strength lies in our people. A team of qualified professionals
            working together with integrity and commitment to deliver
            excellence.
          </HeroDescription>
        </HeroContent>
      </TeamHero>

      <SectionHeader>
        <SectionTitle>Our Partners</SectionTitle>
        <SectionIntro>
          Led by experienced professionals with deep expertise and a commitment
          to excellence.
        </SectionIntro>
      </SectionHeader>

      <PartnerGrid>
        {partners.map((partner) => (
          <PartnerCard key={partner.name}>
            <PartnerAvatar>
              {partner.image ? (
                <PartnerAvatarImage src={partner.image} alt={partner.name} />
              ) : (
                partner.initials
              )}
            </PartnerAvatar>
            <div>
              <h2>{partner.name}</h2>
              <strong>{partner.role}</strong>
              <p>{partner.text}</p>
            </div>
            {isProfileLink(partner.linkedIn) && (
              <LinkedInLink
                href={partner.linkedIn}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${partner.name} on LinkedIn (opens in a new tab)`}
              >
                <FontAwesomeIcon icon={faLinkedinIn} />
              </LinkedInLink>
            )}
          </PartnerCard>
        ))}
      </PartnerGrid>

      <SectionHeader>
        <SectionTitle>Our Teams</SectionTitle>
        <SectionIntro>
          Our teams in Hyderabad and Kolkata work seamlessly to deliver the best
          outcomes for our clients.
        </SectionIntro>
      </SectionHeader>

      <TeamGrid>
        {teams.map((team) => (
          <TeamCard key={team.name}>
            <TeamCardHeader>
              <span aria-hidden="true">
                <FontAwesomeIcon icon={team.icon} />
              </span>
              <div>
                <h2>{team.name}</h2>
                <p>
                  <FontAwesomeIcon icon={locationIcon} />
                  {team.address}
                </p>
              </div>
            </TeamCardHeader>

            {team.members === null && <MemberNote role="status">Loading team…</MemberNote>}
            {team.members?.length === 0 && <MemberNote>Team details will be updated soon.</MemberNote>}
            {team.members?.map((member) => (
              <MemberItem key={`${team.name}-${member.id || member.name}`}>
                <Avatar>
                  {member.image ? <img src={member.image} alt="" loading="lazy" /> : member.initials}
                </Avatar>
                <div>
                  <h3>{member.name}</h3>
                  <p>{member.role}</p>
                </div>
                {isProfileLink(member.linkedIn) && (
                  <LinkedInLink
                    href={member.linkedIn}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${member.name} on LinkedIn (opens in a new tab)`}
                  >
                    <FontAwesomeIcon icon={faLinkedinIn} />
                  </LinkedInLink>
                )}
              </MemberItem>
            ))}
          </TeamCard>
        ))}
      </TeamGrid>

      <StatsPanel aria-label="Team statistics">
        {teamStats.map((item) => (
          <StatCard key={item.label}>
            <span aria-hidden="true">
              <FontAwesomeIcon icon={item.icon} />
            </span>
            <strong>{item.value}</strong>
            <small>{item.label}</small>
          </StatCard>
        ))}
      </StatsPanel>
    </TeamPage>
  );
}

// Only real profile pages get an icon; placeholders ("#", linkedin.com home) are hidden.
const isProfileLink = (url) => /^https:\/\/(www\.)?linkedin\.com\/(in|company)\/[^/]+/i.test(String(url || ""));

export default Team;
