// Names usable as "icon" in video.json. build.mjs reads this list to validate them.
import {Banknote, Bell, Bot, Calendar, Check, Clock, CreditCard, FileText, GitBranch, Globe, GraduationCap, Hammer, Hotel, Mail, MapPin, MessageCircle, Mic, Package, Phone, Repeat, Search, ShieldCheck, ShoppingBag, Store, Table2, Truck, TriangleAlert, User, Users, Utensils, Wrench} from 'lucide-react';

export const ICONS = {
  message: MessageCircle, mail: Mail, phone: Phone, voice: Mic, form: FileText, file: FileText, ai: Bot, branch: GitBranch,
  search: Search, table: Table2, calendar: Calendar, clock: Clock, bell: Bell, repeat: Repeat, check: Check, shield: ShieldCheck,
  alert: TriangleAlert, money: Banknote, card: CreditCard, user: User, team: Users, shop: Store, order: ShoppingBag, stock: Package,
  delivery: Truck, place: MapPin, web: Globe, food: Utensils, hotel: Hotel, school: GraduationCap, repair: Wrench, build: Hammer,
};
