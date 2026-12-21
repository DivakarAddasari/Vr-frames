-- ============================================================
-- VR Frames Sample Data (8 Categories, 16 Products)
-- Safe to re-run (uses INSERT IGNORE / ON DUPLICATE KEY)
-- Note: Default admin & demo customer users are created with
-- fresh bcrypt hashes by `npm run db:init`.
-- ============================================================

USE vr_frames;

-- ------------------------------------------------------------
-- 8 Product Categories
-- ------------------------------------------------------------
INSERT INTO categories (id, name, slug, description, image_url) VALUES
(1, 'Photo Frames', 'photo-frames', 'Refined tabletop and desk frames crafted in brushed brass, matte black metal, and solid hardwood.', 'images/cat-photo-frames.jpg'),
(2, 'Wall Frames', 'wall-frames', 'Architectural gallery-grade wall frames designed to anchor living spaces with museum poise.', 'images/cat-wall-frames.jpg'),
(3, 'Wedding Frames', 'wedding-frames', 'Heirloom ivory, champagne gold, and antique beaded frames preserving timeless vows.', 'images/cat-wedding-frames.jpg'),
(4, 'Family Photo Frames', 'family-photo-frames', 'Coordinated multi-frame portrait sets crafted to celebrate generations together.', 'images/cat-family-frames.jpg'),
(5, 'Collage Frames', 'collage-frames', 'Geometric multi-opening frames with acid-free cream matboards for visual storytelling.', 'images/cat-collage-frames.jpg'),
(6, 'Customized Frames', 'customized-frames', 'Bespoke sizing, custom archival matting, and engraved brass accent plates made to order.', 'images/cat-customized-frames.jpg'),
(7, 'Wooden Frames', 'wooden-frames', 'Hand-finished Indian teak, dark walnut, and white oak moldings highlighting organic grain.', 'images/cat-wooden-frames.jpg'),
(8, 'Premium Frames', 'premium-frames', 'Limited-edition museum-grade brass, leaf-gilded, and floating acrylic collector pieces.', 'images/cat-premium-frames.jpg')
ON DUPLICATE KEY UPDATE
  description = VALUES(description),
  image_url = VALUES(image_url);

-- ------------------------------------------------------------
-- 16 Sample Products (2 per category)
-- ------------------------------------------------------------
INSERT INTO products
  (category_id, name, slug, description, price, compare_at_price, stock, size_options, material, color, image_url, is_featured, is_active)
VALUES
-- Photo Frames
(1, 'Aurelia Brushed Gold Tabletop Frame', 'aurelia-brushed-gold-tabletop-frame',
 'A refined brushed champagne-gold profile paired with an acid-free cotton mat and velvet-lined easel back. Designed for both portrait and landscape tabletop display on consoles, desks, and bookshelves.',
 1299.00, 1699.00, 42, '5x7 in,6x8 in,8x10 in', 'Brushed Aluminum & Low-Glare Glass', 'Champagne Gold', 'images/prod-gold-tabletop.jpg', 1, 1),

(1, 'Obsidian Duo Desk Frame Set', 'obsidian-duo-desk-frame-set',
 'A curated pair uniting matte black and satin brass finishes with archival ivory window mats. Balanced proportions make it ideal for gifting or styling minimalist bedside tables.',
 2199.00, 2799.00, 28, '5x7 in,8x10 in', 'Anodized Metal & Archival Matboard', 'Matte Black & Gold', 'images/cat-photo-frames.jpg', 0, 1),

-- Wall Frames
(2, 'Atelier Gallery Wall Trio', 'atelier-gallery-wall-trio',
 'Three architectural matte black wall frames accented by whisper-thin gold inner fillets. Includes hanging templates and brass D-rings for effortless gallery alignment in living rooms or hallways.',
 4499.00, 5499.00, 18, '12x16 in,16x20 in,18x24 in', 'Solid Ashwood & UV Acrylic', 'Matte Black & Brass', 'images/cat-wall-frames.jpg', 1, 1),

(2, 'Noir Matte Studio Wall Frame', 'noir-matte-studio-wall-frame',
 'Deep gallery-profile black molding that lends dramatic crispness to monochrome prints, posters, and architectural photography. Fitted with shatter-resistant clear glazing.',
 1699.00, 2099.00, 35, '8x10 in,12x16 in,16x20 in,24x36 in', 'Powder-Coated Hardwood & Acrylic', 'Obsidian Black', 'images/prod-obsidian-tabletop.jpg', 0, 1),

-- Wedding Frames
(3, 'Solstice Ivory & Beaded Gold Wedding Frame', 'solstice-ivory-beaded-gold-wedding-frame',
 'An heirloom satin ivory molding framed by delicate antique gold beading and a thick museum-grade cream mat. Crafted to honor wedding portraits, anniversaries, and engagement keepsakes.',
 2899.00, 3599.00, 24, '8x10 in,11x14 in,16x20 in', 'Gilded Hardwood & Museum Glass', 'Ivory & Antique Gold', 'images/cat-wedding-frames.jpg', 1, 1),

(3, 'Heirloom Vows Beaded Portrait Frame', 'heirloom-vows-beaded-portrait-frame',
 'Hand-finished pearl white lacquer trimmed with twin gilded beadwork channels. Arrives in a signature black-and-gold linen keepsake box ready for bridal gifting.',
 3299.00, 3999.00, 16, '8x10 in,12x15 in', 'Hand-Gilded Wood & Velvet Back', 'Pearl White & Gold', 'images/prod-wedding-detail.jpg', 0, 1),

-- Family Photo Frames
(4, 'Legacy Diptych Family Wall Set', 'legacy-diptych-family-wall-set',
 'Two coordinated large-format frames designed to showcase generational family portraits side by side. Balanced ivory mats keep visual harmony across candid and formal photographs.',
 3799.00, 4699.00, 20, '11x14 in,12x16 in,16x20 in', 'Solid Hardwood & Archival Board', 'Matte Black & Warm Gold', 'images/cat-family-frames.jpg', 1, 1),

(4, 'Generations Heritage Portrait Frame', 'generations-heritage-portrait-frame',
 'Warm walnut-toned timber profile built for milestone family portraits, reunion photographs, and cherished home galleries. Sealed with a smooth satin protective lacquer.',
 1999.00, 2499.00, 31, '8x10 in,12x16 in,16x20 in', 'Kiln-Dried Walnut Veneer & Glass', 'Dark Walnut', 'images/cat-wooden-frames.jpg', 0, 1),

-- Collage Frames
(5, 'Gallery Grid 12-Opening Collage Frame', 'gallery-grid-12-opening-collage-frame',
 'A striking architectural multi-opening frame uniting twelve curated apertures inside a crisp black-and-gold border. Precision bevel-cut ivory matboard keeps travel and family stories cohesive.',
 3999.00, 4899.00, 22, '20x24 in,24x30 in', 'Hardwood Molding & Acid-Free Mat', 'Black & Champagne Gold', 'images/cat-collage-frames.jpg', 1, 1),

(5, 'Panorama Stories Multi-Photo Frame', 'panorama-stories-multi-photo-frame',
 'A refined minimalist collage layout engineered for effortless rear loading with brass turn-buttons. Ideal for showcasing wedding highlights, baby milestones, or curated studio prints.',
 2999.00, 3699.00, 27, '16x20 in,20x24 in', 'Engineered Wood & Clear Acrylic', 'Charcoal & Soft Gold', 'images/prod-collage-detail.jpg', 0, 1),

-- Customized Frames
(6, 'Bespoke Atelier Custom Frame', 'bespoke-atelier-custom-frame',
 'Tailored to your exact artwork dimensions with a choice of single or double cotton rag mats, UV-protective glazing, and optional custom engraving notes on checkout.',
 2499.00, 2999.00, 50, 'Custom A4,Custom A3,Custom 18x24 in,Custom 24x36 in', 'Custom Hardwood & Rag Mat', 'Choice of Black/Gold/Walnut', 'images/cat-customized-frames.jpg', 1, 1),

(6, 'Monogram Engraved Keepsake Frame', 'monogram-engraved-keepsake-frame',
 'A luxury matte black and brushed gold bespoke frame paired with a custom-cut bevel mat and personalized bottom title window. Ideal for graduations, awards, and executive gifts.',
 2699.00, 3299.00, 30, '8x10 in,11x14 in,12x16 in', 'Hardwood, Brass Plate & Glass', 'Black & Engraved Brass', 'images/prod-gold-tabletop.jpg', 0, 1),

-- Wooden Frames
(7, 'Malabar Solid Walnut Mitered Frame', 'malabar-solid-walnut-mitered-frame',
 'Precision spline-joined dark walnut frame showcasing rich organic wood grain with hand-rubbed matte oil finish. Every corner is hand-sanded by master frame makers.',
 2299.00, 2899.00, 26, '8x10 in,12x16 in,16x20 in', 'Solid Indian Walnut & Glass', 'Natural Dark Walnut', 'images/cat-wooden-frames.jpg', 0, 1),

(7, 'Artisan Teak & Oak Heritage Frame', 'artisan-teak-oak-heritage-frame',
 'Seasoned teakwood paired with recessed archival backing for lasting structural stability. Delivers understated warmth for botanical illustrations, oils, and fine prints.',
 2599.00, 3199.00, 19, '10x12 in,12x16 in,18x24 in', 'Solid Teakwood & Low-Glare Glass', 'Warm Teak & Honey Oak', 'images/about-studio.jpg', 0, 1),

-- Premium Frames
(8, 'Sovereign Floating Acrylic Frame', 'sovereign-floating-acrylic-frame',
 'Crystal-clear dual cast acrylic panels suspended by solid brushed brass corner standoffs. Gives ink drawings, certificates, and deckled-edge fine art a weightless museum presence.',
 4999.00, 6299.00, 14, '12x16 in,16x20 in,20x28 in', 'Optical Cast Acrylic & Solid Brass', 'Clear & Brushed Gold', 'images/prod-acrylic-float.jpg', 1, 1),

(8, 'Imperial Gold-Leaf Museum Frame', 'imperial-gold-leaf-museum-frame',
 'Hand-gilded gold-leaf ornate molding crafted with museum-grade backing, brass hanging hardware, and UV-blocking glazing. Our flagship statement frame for collectors and interiors.',
 6499.00, 7999.00, 9, '12x16 in,16x20 in,24x36 in', 'Hand-Gilded Wood & Museum Glass', 'Imperial Gold Leaf', 'images/cat-premium-frames.jpg', 1, 1)
ON DUPLICATE KEY UPDATE
  price = VALUES(price),
  image_url = VALUES(image_url),
  is_featured = VALUES(is_featured);
