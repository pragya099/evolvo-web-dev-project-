const base = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
};

const make = (paths) =>
  function Icon({ size = 20, fill, ...props }) {
    return (
      <svg {...base} width={size} height={size} {...(fill ? { fill } : {})} {...props}>
        {paths}
      </svg>
    );
  };

export const SearchIcon = make(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const HeartIcon = make(<path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 1 0-7.4 7.4L12 21.8l8.8-8.8a5.2 5.2 0 0 0 0-7.4Z" />);
export const CartIcon = make(<><circle cx="9" cy="20" r="1.2" /><circle cx="18" cy="20" r="1.2" /><path d="M2 3h3l2.7 12.4a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6" /></>);
export const UserIcon = make(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>);
export const BellIcon = make(<><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" /></>);
export const MenuIcon = make(<><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></>);
export const CloseIcon = make(<><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>);
export const TrashIcon = make(<><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m6 6 1 14h10l1-14" /></>);
export const PlusIcon = make(<><path d="M12 5v14" /><path d="M5 12h14" /></>);
export const MinusIcon = make(<path d="M5 12h14" />);
export const ArrowRightIcon = make(<><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>);
export const CheckIcon = make(<path d="m5 12 5 5L20 7" />);
export const StarIcon = make(<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9Z" />);
export const RecycleIcon = make(<><path d="M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7l2-3.6" /><path d="m9 16-3 3 3 3" /><path d="M11 4.5 12.2 3a1.8 1.8 0 0 1 3 .2l3 5" /><path d="m18.2 4 .6 4.2-4.2.6" /><path d="M17 8.7 19 12.3a1.8 1.8 0 0 1-1.6 2.7H14" /></>);
export const SparkIcon = make(<><path d="M12 3v4" /><path d="M12 17v4" /><path d="M3 12h4" /><path d="M17 12h4" /><path d="m6 6 2.5 2.5" /><path d="m15.5 15.5 2.5 2.5" /><path d="m18 6-2.5 2.5" /><path d="M8.5 15.5 6 18" /></>);
export const TruckIcon = make(<><path d="M1 4h13v12H1z" /><path d="M14 8h4l4 4v4h-8" /><circle cx="6" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>);
export const ShieldIcon = make(<><path d="M12 3 4 6v6c0 5 3.4 8.2 8 9 4.6-.8 8-4 8-9V6Z" /><path d="m9 12 2 2 4-4" /></>);
export const PackageIcon = make(<><path d="m3 7 9-4 9 4-9 4Z" /><path d="M3 7v10l9 4 9-4V7" /><path d="M12 11v10" /></>);
export const FilterIcon = make(<><path d="M3 5h18" /><path d="M6 12h12" /><path d="M10 19h4" /></>);
export const SendIcon = make(<><path d="m22 2-11 11" /><path d="m22 2-7 20-4-9-9-4Z" /></>);
export const LogoutIcon = make(<><path d="M9 21H5V3h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>);
