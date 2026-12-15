// Section components used by /organic-discovery and the dynamic Discovery/Service/Landing pages at /<slug> (see registry/home.ts).
import DiscoveryHeroSection from '../../Discovery/DiscoverySection/DiscoveryHeroSection';
import DiscoveryODShiftSection from '../../Discovery/DiscoverySection/DiscoveryODShiftSection';
import DiscoveryOdwedontSection from '../../Discovery/DiscoverySection/DiscoveryOdwedontSection';
import DiscoveryHowItWorksSection from '../../Discovery/DiscoverySection/DiscoveryHowItWorksSection';
import DiscoveryIntersectionObserver from '../../Discovery/DiscoverySection/DiscoveryIntersectionObserver';
import Discoverycasestudiesection from '../../Discovery/DiscoverySection/Discoverycasestudiesection';
import DiscoveryODAISection from '../../Discovery/DiscoverySection/DiscoveryODAISection';
import DiscoveryODConsistencySection from '../../Discovery/DiscoverySection/DiscoveryODConsistencySection';
import DiscoveryHowWeThinkOrganic from '../../Discovery/DiscoverySection/DiscoveryHowWeThinkOrganic';
import DiscoverydctaSection from '../../Discovery/DiscoverySection/DiscoverydctaSection';
import DiscoveryRichTextSection from '../../Discovery/DiscoverySection/DiscoveryRichTextSection';
import DiscoveryComparisonSection from '../../Discovery/DiscoverySection/DiscoveryComparisonSection';
import type { SectionRegistry } from '../SectionRenderer';

export const DISCOVERY_SECTIONS: SectionRegistry = {
  'sections.discovery-hero': DiscoveryHeroSection,
  'sections.discovery-shift': DiscoveryODShiftSection,
  'sections.discovery-statement': DiscoveryOdwedontSection,
  'sections.discovery-how-it-works': DiscoveryHowItWorksSection,
  'sections.discovery-surfaces': DiscoveryIntersectionObserver,
  'sections.discovery-work': Discoverycasestudiesection,
  'sections.discovery-ai': DiscoveryODAISection,
  'sections.discovery-consistency': DiscoveryODConsistencySection,
  'sections.discovery-principles': DiscoveryHowWeThinkOrganic,
  'sections.discovery-rich-text': DiscoveryRichTextSection,
  'sections.discovery-comparison': DiscoveryComparisonSection,
  'sections.cta-banner': DiscoverydctaSection,
};
