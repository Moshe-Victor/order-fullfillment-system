-- The clothing and accessories for sale.
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> ''),
  category text not null check (btrim(category) <> ''),
  -- Whole pence, including VAT, so sums never lose a penny to rounding. £14.00 is 1400.
  price_pence integer not null check (price_pence between 1 and 1000000)
);

comment on table public.products is 'The clothing and accessories for sale. Every size and colour of a product has the same price.';

-- Each size and colour of a product.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  code text not null unique check (btrim(code) <> ''),
  size text not null check (
    size in ('XS', 'S', 'M', 'L', 'XL', 'XXL', '28', '30', '32', '34', '36', '38', 'One size')
  ),
  colour text not null check (btrim(colour) <> ''),
  unique (product_id, size, colour)
);

comment on table public.product_variants is 'Each size and colour of a product, with its own code.';

-- Nobody can use the tables unless a rule below allows it.
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
revoke all on public.products, public.product_variants from anon, authenticated;

-- Everyone with a role can look products up.
grant select on public.products, public.product_variants to authenticated;

create policy "People with a role can read products"
  on public.products for select
  to authenticated
  using (exists (select from public.profiles where id = (select auth.uid())));

create policy "People with a role can read product variants"
  on public.product_variants for select
  to authenticated
  using (exists (select from public.profiles where id = (select auth.uid())));

-- Only a manager can change a product, and only its price.
grant update (price_pence) on public.products to authenticated;

create policy "Managers can change prices"
  on public.products for update
  to authenticated
  using (
    exists (
      select from public.profiles
      where id = (select auth.uid()) and 'manager' = any (roles)
    )
  );

-- 200 made-up products: the name, category, price in pence and colours of each one.
create temporary table sample_products (
  number integer generated always as identity,
  name text,
  category text,
  price_pence integer,
  colours text[]
);

insert into sample_products (name, category, price_pence, colours) values
  ('Classic T-shirt', 'T-shirts', 1400, '{Black, White, Blue}'),
  ('Slim Fit T-shirt', 'T-shirts', 1400, '{Green, Brown}'),
  ('Long Sleeve T-shirt', 'T-shirts', 1400, '{Black, White}'),
  ('Organic Cotton T-shirt', 'T-shirts', 2100, '{White, Cream}'),
  ('Striped T-shirt', 'T-shirts', 1699, '{White, Grey, Brown}'),
  ('Pocket T-shirt', 'T-shirts', 1400, '{Black, Grey}'),
  ('V-neck T-shirt', 'T-shirts', 1400, '{Blue, Red}'),
  ('Oversized T-shirt', 'T-shirts', 1400, '{Navy, Blue, Cream}'),
  ('Ribbed T-shirt', 'T-shirts', 1400, '{White, Grey, Green}'),
  ('Heavyweight T-shirt', 'T-shirts', 2400, '{Black, Grey, Brown}'),
  ('Graphic T-shirt', 'T-shirts', 1700, '{Green, Pink}'),
  ('Henley T-shirt', 'T-shirts', 1800, '{Grey, Blue}'),
  ('Cropped T-shirt', 'T-shirts', 1199, '{White, Brown}'),
  ('Relaxed T-shirt', 'T-shirts', 1600, '{Pink, Khaki}'),
  ('Scoop Neck T-shirt', 'T-shirts', 1600, '{White, Cream}'),
  ('Raglan T-shirt', 'T-shirts', 1699, '{Navy, Pink}'),
  ('Linen Shirt', 'Shirts', 3499, '{White, Cream, Brown}'),
  ('Oxford Shirt', 'Shirts', 3000, '{Green, Khaki}'),
  ('Denim Shirt', 'Shirts', 3600, '{Black, Blue}'),
  ('Flannel Shirt', 'Shirts', 3400, '{Black, White, Blue}'),
  ('Poplin Shirt', 'Shirts', 3700, '{Blue, Red, Pink}'),
  ('Checked Shirt', 'Shirts', 3699, '{Navy, Green}'),
  ('Short Sleeve Shirt', 'Shirts', 3599, '{Grey, Blue}'),
  ('Grandad Collar Shirt', 'Shirts', 3200, '{Red, Pink}'),
  ('Corduroy Shirt', 'Shirts', 3199, '{Blue, Cream}'),
  ('Twill Shirt', 'Shirts', 3200, '{Blue, Green, Red}'),
  ('Chambray Shirt', 'Shirts', 3700, '{White, Navy}'),
  ('Satin Shirt', 'Shirts', 3699, '{Black, Grey, Pink}'),
  ('Pinstripe Shirt', 'Shirts', 3000, '{Black, Blue}'),
  ('Seersucker Shirt', 'Shirts', 3200, '{Brown, Khaki}'),
  ('Merino Crew Neck Jumper', 'Knitwear', 5000, '{Black, Cream, Brown}'),
  ('Cable Knit Jumper', 'Knitwear', 4500, '{Red, Cream, Burgundy}'),
  ('Lambswool V-neck Jumper', 'Knitwear', 4500, '{Red, Burgundy}'),
  ('Roll Neck Jumper', 'Knitwear', 4199, '{Navy, Pink}'),
  ('Cotton Cardigan', 'Knitwear', 4199, '{Black, White}'),
  ('Chunky Cardigan', 'Knitwear', 4599, '{Green, Brown}'),
  ('Fisherman Jumper', 'Knitwear', 4199, '{Red, Brown}'),
  ('Fair Isle Jumper', 'Knitwear', 4200, '{Green, Brown}'),
  ('Cashmere Blend Jumper', 'Knitwear', 5999, '{Pink, Khaki}'),
  ('Zip Neck Jumper', 'Knitwear', 4499, '{White, Green}'),
  ('Knitted Vest', 'Knitwear', 4699, '{Black, Navy, Cream}'),
  ('Waffle Knit Jumper', 'Knitwear', 4200, '{Navy, Green, Cream}'),
  ('Longline Cardigan', 'Knitwear', 4200, '{White, Burgundy}'),
  ('Shawl Collar Cardigan', 'Knitwear', 4700, '{Navy, Green, Khaki}'),
  ('Classic Hoodie', 'Hoodies', 3399, '{Grey, Green, Cream}'),
  ('Zip-up Hoodie', 'Hoodies', 4000, '{Grey, Red}'),
  ('Oversized Hoodie', 'Hoodies', 4100, '{Pink, Cream}'),
  ('Fleece Hoodie', 'Hoodies', 3800, '{Blue, Pink}'),
  ('Organic Cotton Hoodie', 'Hoodies', 4199, '{Green, Pink, Khaki}'),
  ('Crew Neck Sweatshirt', 'Hoodies', 3799, '{Grey, Pink}'),
  ('Half Zip Sweatshirt', 'Hoodies', 3599, '{Brown, Khaki}'),
  ('Cropped Hoodie', 'Hoodies', 3399, '{White, Green, Burgundy}'),
  ('Heavyweight Sweatshirt', 'Hoodies', 4000, '{Grey, Khaki}'),
  ('Striped Sweatshirt', 'Hoodies', 3900, '{Green, Burgundy}'),
  ('Lightweight Hoodie', 'Hoodies', 3600, '{Red, Pink, Khaki}'),
  ('Raglan Sweatshirt', 'Hoodies', 4100, '{Navy, Burgundy, Khaki}'),
  ('Denim Jacket', 'Jackets', 6499, '{Black, Blue}'),
  ('Bomber Jacket', 'Jackets', 6900, '{Green, Burgundy}'),
  ('Puffer Jacket', 'Jackets', 8500, '{Black, Khaki}'),
  ('Waxed Jacket', 'Jackets', 9300, '{White, Navy, Cream}'),
  ('Wool Overcoat', 'Jackets', 13000, '{Black, Grey}'),
  ('Trench Coat', 'Jackets', 10699, '{Grey, Green, Brown}'),
  ('Quilted Jacket', 'Jackets', 6700, '{Black, Green}'),
  ('Parka', 'Jackets', 10300, '{Navy, Red, Cream}'),
  ('Harrington Jacket', 'Jackets', 6899, '{Black, Navy, Pink}'),
  ('Rain Jacket', 'Jackets', 6899, '{Navy, Khaki}'),
  ('Corduroy Jacket', 'Jackets', 6800, '{Black, Cream}'),
  ('Peacoat', 'Jackets', 10700, '{White, Pink, Cream}'),
  ('Fleece Jacket', 'Jackets', 6899, '{Black, Blue}'),
  ('Chore Jacket', 'Jackets', 6299, '{Black, Cream}'),
  ('Padded Gilet', 'Jackets', 6300, '{Green, Pink}'),
  ('Linen Blazer', 'Jackets', 9400, '{Grey, Blue, Cream}'),
  ('Tweed Blazer', 'Jackets', 9300, '{Grey, Cream}'),
  ('Duffle Coat', 'Jackets', 11500, '{Grey, Cream}'),
  ('Slim Jeans', 'Jeans', 4300, '{Black, Grey, Blue}'),
  ('Straight Leg Jeans', 'Jeans', 4500, '{Black, Grey, Blue}'),
  ('Skinny Jeans', 'Jeans', 4500, '{Black, Grey, Blue}'),
  ('Bootcut Jeans', 'Jeans', 4499, '{Black, Grey, Blue}'),
  ('Relaxed Jeans', 'Jeans', 4299, '{Black, Grey}'),
  ('Wide Leg Jeans', 'Jeans', 5000, '{Black, Grey, Blue}'),
  ('Tapered Jeans', 'Jeans', 4499, '{Black, Grey}'),
  ('High Waist Jeans', 'Jeans', 4799, '{Black, Grey}'),
  ('Mom Fit Jeans', 'Jeans', 4800, '{Black, Grey}'),
  ('Stretch Jeans', 'Jeans', 5000, '{Black, Grey}'),
  ('Raw Denim Jeans', 'Jeans', 5000, '{Black, Grey, Blue}'),
  ('Cropped Jeans', 'Jeans', 4700, '{Black, Grey, Blue}'),
  ('Slim Chinos', 'Trousers', 3699, '{Black, Green}'),
  ('Straight Chinos', 'Trousers', 3900, '{Black, Green, Red}'),
  ('Linen Trousers', 'Trousers', 3900, '{White, Grey, Khaki}'),
  ('Cargo Trousers', 'Trousers', 3499, '{Black, Navy}'),
  ('Corduroy Trousers', 'Trousers', 3700, '{Blue, Burgundy}'),
  ('Tailored Trousers', 'Trousers', 3799, '{Green, Pink, Brown}'),
  ('Pleated Trousers', 'Trousers', 3499, '{White, Navy, Red}'),
  ('Wide Leg Trousers', 'Trousers', 3700, '{White, Blue, Khaki}'),
  ('Drawstring Trousers', 'Trousers', 3900, '{White, Blue}'),
  ('Wool Blend Trousers', 'Trousers', 4499, '{Blue, Red, Brown}'),
  ('Chino Shorts', 'Trousers', 2599, '{White, Navy, Grey}'),
  ('Linen Shorts', 'Trousers', 2799, '{Blue, Burgundy}'),
  ('Cargo Shorts', 'Trousers', 2800, '{Blue, Pink}'),
  ('Denim Shorts', 'Trousers', 3000, '{Black, Blue}'),
  ('Wrap Dress', 'Dresses', 4599, '{Cream, Khaki}'),
  ('Shirt Dress', 'Dresses', 4800, '{Grey, Pink, Khaki}'),
  ('Midi Dress', 'Dresses', 4400, '{Red, Pink, Burgundy}'),
  ('Maxi Dress', 'Dresses', 4800, '{Blue, Cream}'),
  ('Slip Dress', 'Dresses', 4899, '{Grey, Green}'),
  ('Jersey Dress', 'Dresses', 4200, '{Navy, Red, Burgundy}'),
  ('Linen Dress', 'Dresses', 4600, '{Black, White}'),
  ('Knitted Dress', 'Dresses', 4900, '{Navy, Red}'),
  ('Denim Dress', 'Dresses', 4399, '{Black, Blue}'),
  ('Tiered Dress', 'Dresses', 4600, '{Black, Blue, Pink}'),
  ('Pleated Dress', 'Dresses', 4399, '{Black, Blue}'),
  ('Floral Tea Dress', 'Dresses', 4600, '{Black, Grey, Green}'),
  ('Pinafore Dress', 'Dresses', 4599, '{Black, Green}'),
  ('Belted Dress', 'Dresses', 4699, '{Cream, Burgundy}'),
  ('Smock Dress', 'Dresses', 4399, '{White, Blue}'),
  ('Bodycon Dress', 'Dresses', 4199, '{Black, Brown}'),
  ('Denim Skirt', 'Skirts', 3199, '{Black, Blue}'),
  ('Pleated Midi Skirt', 'Skirts', 2900, '{Navy, Brown, Burgundy}'),
  ('A-line Skirt', 'Skirts', 3200, '{Navy, Blue, Pink}'),
  ('Pencil Skirt', 'Skirts', 3400, '{Black, Cream}'),
  ('Wrap Skirt', 'Skirts', 3400, '{Navy, Cream, Khaki}'),
  ('Linen Midi Skirt', 'Skirts', 2700, '{Brown, Burgundy}'),
  ('Corduroy Skirt', 'Skirts', 2700, '{Grey, Burgundy, Khaki}'),
  ('Satin Slip Skirt', 'Skirts', 3399, '{Green, Burgundy}'),
  ('Tiered Maxi Skirt', 'Skirts', 2900, '{Black, Cream}'),
  ('Button Front Skirt', 'Skirts', 3399, '{Grey, Pink, Burgundy}'),
  ('Ribbed Beanie', 'Hats', 1699, '{Cream, Khaki}'),
  ('Cable Knit Beanie', 'Hats', 1899, '{White, Blue, Pink}'),
  ('Bobble Hat', 'Hats', 1299, '{Grey, Khaki}'),
  ('Baseball Cap', 'Hats', 1500, '{Red, Pink}'),
  ('Bucket Hat', 'Hats', 1500, '{Black, Blue, Brown}'),
  ('Flat Cap', 'Hats', 2000, '{Navy, Brown}'),
  ('Wool Fedora', 'Hats', 2399, '{Blue, Brown, Khaki}'),
  ('Straw Sun Hat', 'Hats', 1899, '{Black, Pink}'),
  ('Trapper Hat', 'Hats', 1700, '{Grey, Khaki}'),
  ('Fisherman Beanie', 'Hats', 2000, '{Blue, Pink, Cream}'),
  ('Corduroy Cap', 'Hats', 1800, '{Grey, Cream}'),
  ('Beret', 'Hats', 1700, '{Black, Blue}'),
  ('Wool Scarf', 'Scarves and gloves', 2799, '{Blue, Red, Pink}'),
  ('Tartan Scarf', 'Scarves and gloves', 1800, '{White, Brown}'),
  ('Silk Neck Scarf', 'Scarves and gloves', 2699, '{Navy, Blue, Green}'),
  ('Chunky Knit Scarf', 'Scarves and gloves', 2200, '{White, Blue, Green}'),
  ('Lightweight Scarf', 'Scarves and gloves', 1800, '{Black, Red}'),
  ('Cashmere Blend Scarf', 'Scarves and gloves', 3299, '{Pink, Burgundy}'),
  ('Snood', 'Scarves and gloves', 2099, '{Green, Red}'),
  ('Printed Bandana', 'Scarves and gloves', 1199, '{Black, Green}'),
  ('Knitted Gloves', 'Scarves and gloves', 1599, '{White, Grey}'),
  ('Leather Gloves', 'Scarves and gloves', 4099, '{Black, Brown}'),
  ('Touchscreen Gloves', 'Scarves and gloves', 2299, '{White, Red}'),
  ('Fingerless Gloves', 'Scarves and gloves', 2100, '{White, Green, Red}'),
  ('Wool Mittens', 'Scarves and gloves', 2299, '{White, Blue}'),
  ('Suede Gloves', 'Scarves and gloves', 2700, '{Black, Brown}'),
  ('Canvas Tote Bag', 'Bags', 1700, '{Grey, Blue}'),
  ('Leather Tote Bag', 'Bags', 4900, '{Black, Brown}'),
  ('Cross Body Bag', 'Bags', 2800, '{Black, Burgundy}'),
  ('Everyday Backpack', 'Bags', 4300, '{White, Grey, Cream}'),
  ('Mini Backpack', 'Bags', 4000, '{Pink, Brown}'),
  ('Weekend Holdall', 'Bags', 4799, '{Black, Pink}'),
  ('Bum Bag', 'Bags', 3199, '{Green, Red}'),
  ('Messenger Bag', 'Bags', 2999, '{Blue, Burgundy, Khaki}'),
  ('Laptop Bag', 'Bags', 3100, '{Pink, Cream}'),
  ('Drawstring Bag', 'Bags', 2000, '{Navy, Burgundy}'),
  ('Bucket Bag', 'Bags', 2799, '{Grey, Cream}'),
  ('Clutch Bag', 'Bags', 3100, '{Navy, Red}'),
  ('Shoulder Bag', 'Bags', 3199, '{Navy, Green}'),
  ('Shopper Bag', 'Bags', 3199, '{Blue, Green}'),
  ('Wash Bag', 'Bags', 2600, '{Red, Khaki}'),
  ('Roll Top Backpack', 'Bags', 4300, '{Grey, Blue, Red}'),
  ('Classic Leather Belt', 'Belts', 3000, '{Black, Brown}'),
  ('Woven Belt', 'Belts', 2199, '{Navy, Burgundy}'),
  ('Suede Belt', 'Belts', 3200, '{Black, Brown}'),
  ('Reversible Belt', 'Belts', 1700, '{White, Blue}'),
  ('Canvas Belt', 'Belts', 1900, '{Blue, Red, Pink}'),
  ('Skinny Belt', 'Belts', 1700, '{Black, Navy}'),
  ('Wide Waist Belt', 'Belts', 2200, '{Pink, Brown}'),
  ('Braided Belt', 'Belts', 1899, '{Grey, Pink, Khaki}'),
  ('Studded Belt', 'Belts', 1699, '{Navy, Cream}'),
  ('Western Belt', 'Belts', 2399, '{Pink, Burgundy, Khaki}'),
  ('Ankle Socks', 'Socks', 600, '{Black, Navy}'),
  ('Cotton Crew Socks', 'Socks', 600, '{Blue, Burgundy}'),
  ('Wool Boot Socks', 'Socks', 600, '{White, Red, Burgundy}'),
  ('Striped Socks', 'Socks', 599, '{Grey, Red, Brown}'),
  ('Trainer Socks', 'Socks', 799, '{Black, Cream, Khaki}'),
  ('Cashmere Blend Socks', 'Socks', 1400, '{Green, Burgundy}'),
  ('Spotted Socks', 'Socks', 600, '{Grey, Cream}'),
  ('Sports Socks', 'Socks', 999, '{Burgundy, Khaki}'),
  ('Thermal Socks', 'Socks', 799, '{Pink, Burgundy}'),
  ('Bamboo Socks', 'Socks', 1100, '{Grey, Burgundy}'),
  ('Knee High Socks', 'Socks', 900, '{Black, Pink}'),
  ('Slipper Socks', 'Socks', 1699, '{Green, Burgundy}'),
  ('Leather Wallet', 'Accessories', 3699, '{Black, Brown}'),
  ('Card Holder', 'Accessories', 1399, '{White, Grey, Pink}'),
  ('Silk Tie', 'Accessories', 2499, '{Grey, Pink}'),
  ('Knitted Tie', 'Accessories', 1599, '{White, Brown}'),
  ('Bow Tie', 'Accessories', 1900, '{Red, Pink}'),
  ('Pocket Square', 'Accessories', 2099, '{Black, Navy, Red}'),
  ('Classic Sunglasses', 'Accessories', 2199, '{Black, Navy, Red}'),
  ('Round Sunglasses', 'Accessories', 2699, '{Green, Pink}'),
  ('Hair Scrunchie', 'Accessories', 1099, '{Navy, Green}'),
  ('Compact Umbrella', 'Accessories', 1599, '{Black, Pink, Khaki}');

insert into public.products (name, category, price_pence)
select name, category, price_pence from sample_products;

-- The sizes each category comes in, and the letters that start its codes.
create temporary table sample_categories (category text, letters text, sizes text[]);

insert into sample_categories values
  ('T-shirts', 'TSH', '{XS, S, M, L, XL, XXL}'),
  ('Shirts', 'SHI', '{S, M, L, XL, XXL}'),
  ('Knitwear', 'KNI', '{S, M, L, XL}'),
  ('Hoodies', 'HOO', '{XS, S, M, L, XL, XXL}'),
  ('Jackets', 'JAC', '{S, M, L, XL}'),
  ('Jeans', 'JEA', '{28, 30, 32, 34, 36, 38}'),
  ('Trousers', 'TRO', '{28, 30, 32, 34, 36, 38}'),
  ('Dresses', 'DRE', '{XS, S, M, L, XL}'),
  ('Skirts', 'SKI', '{XS, S, M, L, XL}'),
  ('Hats', 'HAT', '{One size}'),
  ('Scarves and gloves', 'SCA', '{One size}'),
  ('Bags', 'BAG', '{One size}'),
  ('Belts', 'BEL', '{S, M, L}'),
  ('Socks', 'SOC', '{One size}'),
  ('Accessories', 'ACC', '{One size}');

create temporary table sample_colours (colour text, letters text);

insert into sample_colours values
  ('Black', 'BLK'),
  ('White', 'WHT'),
  ('Navy', 'NVY'),
  ('Grey', 'GRY'),
  ('Blue', 'BLU'),
  ('Green', 'GRN'),
  ('Red', 'RED'),
  ('Pink', 'PNK'),
  ('Cream', 'CRM'),
  ('Brown', 'BRN'),
  ('Burgundy', 'BUR'),
  ('Khaki', 'KHA');

-- One variant for every colour and size, with a code such as TSH-001-BLU-M.
insert into public.product_variants (product_id, code, size, colour)
select
  products.id,
  concat_ws(
    '-',
    sample_categories.letters,
    lpad(sample_products.number::text, 3, '0'),
    sample_colours.letters,
    case size when 'One size' then 'ONE' else size end
  ),
  size,
  sample_colours.colour
from sample_products
join public.products using (name)
join sample_categories on sample_categories.category = sample_products.category
cross join unnest(sample_categories.sizes) as size
join sample_colours on sample_colours.colour = any (sample_products.colours);

drop table sample_products, sample_categories, sample_colours;
