SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS RaidParticipants;
DROP TABLE IF EXISTS Raids;
DROP TABLE IF EXISTS Trainers;
DROP TABLE IF EXISTS Gyms;
DROP TABLE IF EXISTS PokemonSpecies;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE PokemonSpecies (
    pokemon_id INT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    primary_type VARCHAR(30) NOT NULL,
    base_cp INT NOT NULL,
);

CREATE TABLE Gyms (
    gym_id INT AUTO_INCREMENT PRIMARY KEY,
    gym_name VARCHAR(100) NOT NULL,
    badge_type VARCHAR(50) NOT NULL,
    region VARCHAR(50) NOT NULL,
);

CREATE TABLE Trainers (
    trainer_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    trainer_level INT NOT NULL,
    team ENUM('Valor', 'Mystic', 'Instinct') NOT NULL
);

CREATE TABLE Raids (
    id INT AUTO_INCREMENT PRIMARY KEY,
    date DATE NOT NULL,
    time TIME NOT NULL,
    tier TINYINT NOT NULL CHECK (tier BETWEEN 1 AND 5),
    status ENUM('Scheduled', 'Won', 'Lost') NOT NULL DEFAULT 'Scheduled',
    gym_id INT NOT NULL,
    boss_pokemon_id INT NOT NULL,
    damage_dealt INT DEFAULT 0,
    time_taken_seconds INT DEFAULT NULL,
    INDEX idx_raids_date (date),
    INDEX idx_raids_status_date (status, date),
    INDEX idx_raids_tier_date (tier, date),
    INDEX idx_raids_gym_date (gym_id, date),
    INDEX idx_raids_boss_date (boss_pokemon_id, date),
    FOREIGN KEY (gym_id) REFERENCES Gyms(gym_id) ON UPDATE CASCADE,
    FOREIGN KEY (boss_pokemon_id) REFERENCES PokemonSpecies(pokemon_id) ON UPDATE CASCADE
);

CREATE TABLE RaidParticipants (
    raid_id INT NOT NULL,
    trainer_id INT NOT NULL,
    fainted_pokemon_count INT NOT NULL DEFAULT 0,
    PRIMARY KEY (raid_id, trainer_id),
    FOREIGN KEY (raid_id) REFERENCES Raids(id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (trainer_id) REFERENCES Trainers(trainer_id) ON DELETE CASCADE ON UPDATE CASCADE
);









-- -----------------------------------------------------
-- 1. Seed PokemonSpecies
-- -----------------------------------------------------
INSERT INTO PokemonSpecies (pokemon_id, name, primary_type, base_cp) VALUES
(6,   'Charizard',  'Fire',     2889),
(9,   'Blastoise',  'Water',    2466),
(94,  'Gengar',     'Ghost',    2878),
(131, 'Lapras',     'Water',    2641),
(143, 'Snorlax',    'Normal',   3225),
(150, 'Mewtwo',     'Psychic',  4178),
(248, 'Tyranitar',  'Rock',     3834),
(249, 'Lugia',      'Psychic',  3703),
(382, 'Kyogre',     'Water',    4115),
(383, 'Groudon',    'Ground',   4115),
(384, 'Rayquaza',   'Dragon',   3835),
(448, 'Lucario',    'Fighting', 2703);

-- -----------------------------------------------------
-- 2. Seed Gyms
-- -----------------------------------------------------
INSERT INTO Gyms (gym_name, badge_type, region) VALUES
('Cerulean Gym',       'Cascade Badge', 'Kanto'),
('Vermilion Gym',      'Thunder Badge', 'Kanto'),
('Saffron Gym',        'Marsh Badge',   'Kanto'),
('Goldenrod Gym',      'Plain Badge',   'Johto'),
('Blackthorn Gym',     'Rising Badge',  'Johto'),
('Rustboro Gym',       'Stone Badge',   'Hoenn'),
('Sootopolis Gym',     'Rain Badge',    'Hoenn'),
('Hearthome Gym',      'Relic Badge',   'Sinnoh');

-- -----------------------------------------------------
-- 3. Seed Trainers
-- -----------------------------------------------------
INSERT INTO Trainers (username, trainer_level, team) VALUES
('Sabrina',     50, 'Valor'),
('Oak',         49, 'Mystic'),
('Blaine',      47, 'Instinct'),
('Giovanni',    45, 'Valor'),
('Blue',        42, 'Mystic'),
('Falkner',     41, 'Instinct'),
('Pryce',       50, 'Valor'),
('Cynthia',     50, 'Mystic'),
('Clair',       48, 'Instinct'),
('Fantina',     39, 'Valor'),
('Lyra',        38, 'Instinct'),
('Gardenia',    44, 'Mystic');

-- -----------------------------------------------------
-- 4. Seed Raids
-- -----------------------------------------------------
INSERT INTO Raids (id, date, time, tier, status, gym_id, boss_pokemon_id, damage_dealt, time_taken_seconds) VALUES
(1,  '2026-10-01', '10:00:00', 5, 'Won',       1, 150, 150000, 185), -- Mewtwo @ Cerulean
(2,  '2026-10-02', '11:30:00', 5, 'Lost',      1, 382, 112000, 300), -- Kyogre @ Cerulean
(3,  '2026-10-05', '14:15:00', 3, 'Won',       2, 94,   45000, 95),  -- Gengar @ Vermilion
(4,  '2026-10-08', '09:00:00', 4, 'Won',       3, 6,    78000, 160), -- Charizard @ Saffron
(5,  '2026-10-12', '16:45:00', 5, 'Won',       4, 249, 150000, 240), -- Lugia @ Goldenrod
(6,  '2026-10-15', '13:00:00', 5, 'Lost',      5, 384,  98000, 300), -- Rayquaza @ Blackthorn
(7,  '2026-10-20', '12:30:00', 4, 'Won',       6, 248,  82000, 145), -- Tyranitar @ Rustboro
(8,  '2026-10-25', '15:00:00', 5, 'Won',       7, 383, 150000, 210), -- Groudon @ Sootopolis
(9,  '2026-11-01', '17:15:00', 3, 'Won',       8, 448,  45000, 80),  -- Lucario @ Hearthome
(10, '2026-11-05', '18:00:00', 5, 'Won',       1, 150, 150000, 172), -- Mewtwo @ Cerulean
(11, '2026-11-07', '11:00:00', 4, 'Won',       2, 143,  80000, 195), -- Snorlax @ Vermilion
(12, '2026-11-09', '14:00:00', 5, 'Scheduled', 3, 382,      0, NULL),-- Scheduled Kyogre
(13, '2026-11-10', '16:30:00', 5, 'Scheduled', 4, 384,      0, NULL);-- Scheduled Rayquaza

-- -----------------------------------------------------
-- 5. Seed RaidParticipants
-- -----------------------------------------------------
INSERT INTO RaidParticipants (raid_id, trainer_id, fainted_pokemon_count) VALUES
-- Raid 1 (Tier 5 Mewtwo - Won by 4 trainers)
(1, 1, 2),
(1, 2, 1),
(1, 7, 3),
(1, 8, 2),

-- Raid 2 (Tier 5 Kyogre - Lost by 3 trainers)
(2, 4, 6),
(2, 5, 5),
(2, 6, 6),

-- Raid 3 (Tier 3 Gengar - Won by 2 trainers)
(3, 3, 0),
(3, 11, 1),

-- Raid 4 (Tier 4 Charizard - Won by 3 trainers)
(4, 2, 2),
(4, 5, 1),
(4, 12, 3),

-- Raid 5 (Tier 5 Lugia - Won by 5 trainers)
(5, 1, 3),
(5, 7, 4),
(5, 8, 2),
(5, 9, 3),
(5, 10, 5),

-- Raid 6 (Tier 5 Rayquaza - Lost by 3 trainers)
(6, 4, 6),
(6, 6, 6),
(6, 11, 6),

-- Raid 7 (Tier 4 Tyranitar - Won by 3 trainers)
(7, 3, 1),
(7, 9, 2),
(7, 12, 2),

-- Raid 8 (Tier 5 Groudon - Won by 4 trainers)
(8, 1, 3),
(8, 2, 2),
(8, 8, 1),
(8, 9, 4),

-- Raid 9 (Tier 3 Lucario - Won by 2 trainers)
(9, 6, 0),
(9, 10, 1),

-- Raid 10 (Tier 5 Mewtwo - Won by 4 trainers)
(10, 1, 2),
(10, 4, 3),
(10, 7, 1),
(10, 8, 1),

-- Raid 11 (Tier 4 Snorlax - Won by 3 trainers)
(11, 3, 2),
(11, 5, 1),
(11, 12, 4),

-- Raid 12 (Tier 5 Kyogre - Scheduled, signed up)
(12, 1, 0),
(12, 2, 0),
(12, 5, 0),

-- Raid 13 (Tier 5 Rayquaza - Scheduled, signed up)
(13, 7, 0),
(13, 8, 0);