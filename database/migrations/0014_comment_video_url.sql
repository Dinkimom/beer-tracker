-- Фотокарточка со ссылкой на видео (YouTube, Rutube, VK Видео, Vimeo, Loom, видеофайл):
-- kind = 'image' без файла, ссылка — здесь. Превью и адрес плеера строит клиент по ссылке.
ALTER TABLE comments ADD COLUMN IF NOT EXISTS video_url TEXT;
