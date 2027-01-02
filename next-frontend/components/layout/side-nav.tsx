import { HomeIcon } from "@/components/icons/home-icon"
import { ThumbsUpIcon } from "@/components/icons/thumbs-up-icon"
import { YourVideosIcon } from "@/components/icons/your-videos-icon"
import { SideNavItem } from "@/components/layout/side-nav-item"

function SideNav() {
  return (
    <nav
      data-slot="side-nav"
      aria-label="Main"
      className="flex w-64 shrink-0 flex-col border-r border-border py-4"
    >
      <SideNavItem href="/" label="Home" icon={<HomeIcon />} />
      <h2 className="px-4 pt-4 pb-2 text-h3">You</h2>
      <SideNavItem
        href="/my-videos"
        label="Your videos"
        icon={<YourVideosIcon />}
      />
      <SideNavItem label="Liked videos" icon={<ThumbsUpIcon />} />
    </nav>
  )
}

export { SideNav }
