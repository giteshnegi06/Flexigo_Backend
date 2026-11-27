// Amenities every FlexiGo home starts with. New homes created in the admin panel get this list too.
import type { amenityGroupEnum } from "./schema.js";

export const defaultAmenities: Array<[(typeof amenityGroupEnum.enumValues)[number], string]> = [
  ["comfort", "Room heaters"],
  ["comfort", "Smart TV"],
  ["comfort", "Fresh linen and towels"],
  ["kitchen", "Refrigerator, induction hob and kettle"],
  ["kitchen", "Cookware, plates, cutlery and glasses"],
  ["work", "High-speed Wi-Fi"],
  ["work", "Dedicated workspace"],
  ["safety", "Gas leakage alarm"],
  ["safety", "First aid kit"],
  ["safety", "Power backup"],
  ["safety", "Gated community with reception"],
  ["outside", "Shared terrace garden with gazebo"],
  ["outside", "Free parking"],
  ["outside", "Lift access"],
  ["outside", "Children's play area in the society"],
];
