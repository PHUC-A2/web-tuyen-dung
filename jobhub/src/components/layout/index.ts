/**
 * Component layout dùng chung: Header, Footer, Sidebar và khung Dashboard cho Client/Admin.
 */
export { BrandLogo, type BrandLogoProps } from './BrandLogo';
export { ContentHero, type ContentHeroProps } from './ContentHero';
export { DashboardShell, type DashboardShellProps, type DashboardVariant } from './DashboardShell';
export { Footer } from './Footer';
export { Header } from './Header';
export { NotFoundView, type NotFoundViewProps } from './NotFoundView';
export { Sidebar, SidebarNav, type SidebarNavProps, type SidebarProps } from './Sidebar';
export {
  ADMIN_NAV,
  DASHBOARD_NAV,
  EMPLOYER_NAV,
  resolveActiveKey,
  type SidebarNavGroup,
  type SidebarNavItem,
} from './nav-config';
