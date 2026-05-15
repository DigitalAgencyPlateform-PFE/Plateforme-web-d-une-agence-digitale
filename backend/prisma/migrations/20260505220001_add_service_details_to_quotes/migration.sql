-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(180) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` VARCHAR(20) NOT NULL DEFAULT 'admin',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `services` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(180) NOT NULL,
    `title_fr` VARCHAR(200) NOT NULL,
    `title_en` VARCHAR(200) NOT NULL,
    `excerpt_fr` TEXT NULL,
    `excerpt_en` TEXT NULL,
    `description_fr` LONGTEXT NULL,
    `description_en` LONGTEXT NULL,
    `icon` VARCHAR(80) NULL,
    `image_url` VARCHAR(500) NULL,
    `base_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `services_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_questions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `service_id` INTEGER NOT NULL,
    `label_fr` VARCHAR(500) NOT NULL,
    `label_en` VARCHAR(500) NOT NULL,
    `field_type` VARCHAR(30) NOT NULL DEFAULT 'text',
    `options_fr` TEXT NULL,
    `options_en` TEXT NULL,
    `required` BOOLEAN NULL DEFAULT false,
    `active` BOOLEAN NULL DEFAULT true,
    `order` INTEGER NULL DEFAULT 0,
    `created_at` DATETIME(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_sq_service`(`service_id`, `order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `portfolio` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(180) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `client` VARCHAR(150) NULL,
    `category` VARCHAR(100) NULL,
    `description_fr` TEXT NULL,
    `description_en` TEXT NULL,
    `cover_url` VARCHAR(500) NULL,
    `url` VARCHAR(500) NULL,
    `year` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `portfolio_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `blog_posts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(180) NOT NULL,
    `title_fr` VARCHAR(220) NOT NULL,
    `title_en` VARCHAR(220) NOT NULL,
    `excerpt_fr` TEXT NULL,
    `excerpt_en` TEXT NULL,
    `content_fr` LONGTEXT NULL,
    `content_en` LONGTEXT NULL,
    `cover_url` VARCHAR(500) NULL,
    `author` VARCHAR(120) NULL,
    `published` BOOLEAN NOT NULL DEFAULT true,
    `published_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `blog_posts_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `team_members` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `role_fr` VARCHAR(120) NULL,
    `role_en` VARCHAR(120) NULL,
    `photo_url` VARCHAR(500) NULL,
    `bio_fr` TEXT NULL,
    `bio_en` TEXT NULL,
    `socials` LONGTEXT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `testimonials` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_name` VARCHAR(150) NOT NULL,
    `company` VARCHAR(150) NULL,
    `message_fr` TEXT NULL,
    `message_en` TEXT NULL,
    `rating` INTEGER NOT NULL DEFAULT 5,
    `avatar_url` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `faqs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `question_fr` TEXT NOT NULL,
    `question_en` TEXT NOT NULL,
    `answer_fr` TEXT NOT NULL,
    `answer_en` TEXT NOT NULL,
    `category` VARCHAR(80) NULL,
    `position` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quotes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `full_name` VARCHAR(160) NOT NULL,
    `email` VARCHAR(180) NOT NULL,
    `phone` VARCHAR(40) NULL,
    `company` VARCHAR(160) NULL,
    `service_ids` LONGTEXT NULL,
    `service_details` LONGTEXT NULL,
    `budget` DECIMAL(10, 2) NULL,
    `deadline` VARCHAR(80) NULL,
    `message` TEXT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'new',
    `pdf_url` VARCHAR(500) NULL,
    `total_price` DECIMAL(10, 2) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `appointments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `full_name` VARCHAR(160) NOT NULL,
    `email` VARCHAR(180) NOT NULL,
    `phone` VARCHAR(40) NULL,
    `subject` VARCHAR(220) NULL,
    `date_time` DATETIME(3) NOT NULL,
    `notes` TEXT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `contact_messages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `full_name` VARCHAR(160) NOT NULL,
    `email` VARCHAR(180) NOT NULL,
    `subject` VARCHAR(220) NULL,
    `message` TEXT NOT NULL,
    `read_flag` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `newsletter_subscribers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(180) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `newsletter_subscribers_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `chat_messages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `session_id` VARCHAR(80) NOT NULL,
    `role` VARCHAR(20) NOT NULL,
    `content` TEXT NOT NULL,
    `language` VARCHAR(5) NOT NULL DEFAULT 'fr',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `chat_messages_session_id_idx`(`session_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `page_visits` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `path` VARCHAR(300) NOT NULL,
    `referrer` VARCHAR(500) NULL,
    `ip` VARCHAR(60) NULL,
    `user_agent` VARCHAR(500) NULL,
    `visited_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `page_visits_path_idx`(`path`),
    INDEX `page_visits_visited_at_idx`(`visited_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `service_questions` ADD CONSTRAINT `fk_sq_service` FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE CASCADE ON UPDATE RESTRICT;
