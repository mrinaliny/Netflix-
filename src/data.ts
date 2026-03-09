import { Type } from "@google/genai";

export interface NetflixTitle {
  show_id: string;
  type: 'Movie' | 'TV Show';
  title: string;
  director: string;
  cast: string;
  country: string;
  date_added: string;
  release_year: number;
  rating: string;
  duration: string;
  listed_in: string;
  description: string;
}

// Mock data generator to simulate the Kaggle dataset
export const generateMockData = (count: number = 500): NetflixTitle[] => {
  const genres = ['Dramas', 'Comedies', 'International TV Shows', 'Action & Adventure', 'Documentaries', 'Horror Movies', 'Sci-Fi & Fantasy', 'Thrillers', 'Kids\' TV', 'Romantic Movies'];
  const countries = ['United States', 'India', 'United Kingdom', 'Canada', 'Japan', 'South Korea', 'France', 'Spain', 'Mexico', 'Turkey'];
  const ratings = ['TV-MA', 'TV-14', 'TV-PG', 'R', 'PG-13', 'TV-Y7', 'TV-Y', 'PG', 'G'];
  const types: ('Movie' | 'TV Show')[] = ['Movie', 'TV Show'];

  return Array.from({ length: count }, (_, i) => {
    const type = types[Math.floor(Math.random() * types.length)];
    const releaseYear = 2010 + Math.floor(Math.random() * 15);
    const genreCount = 1 + Math.floor(Math.random() * 2);
    const selectedGenres = Array.from({ length: genreCount }, () => genres[Math.floor(Math.random() * genres.length)]);
    
    return {
      show_id: `s${i + 1}`,
      type,
      title: `${type} Title ${i + 1}`,
      director: `Director ${Math.floor(Math.random() * 50)}`,
      cast: `Actor A, Actor B, Actor C`,
      country: countries[Math.floor(Math.random() * countries.length)],
      date_added: `January ${1 + Math.floor(Math.random() * 28)}, ${releaseYear + Math.floor(Math.random() * 2)}`,
      release_year: releaseYear,
      rating: ratings[Math.floor(Math.random() * ratings.length)],
      duration: type === 'Movie' ? `${80 + Math.floor(Math.random() * 100)} min` : `${1 + Math.floor(Math.random() * 10)} Seasons`,
      listed_in: selectedGenres.join(', '),
      description: "A sample description for this content piece to simulate the real dataset."
    };
  });
};
