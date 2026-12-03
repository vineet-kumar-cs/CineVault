import React, { useState } from 'react';
import godFallback from '../assets/god.jpg';

const Movie = ({ title, year, image, onClick }) => {
  const [imgError, setImgError] = useState(false);
  const posterSrc = image && image !== 'N/A' && !imgError ? image : godFallback;

  return (
    <div
      onClick={onClick}
      className="group cursor-pointer w-40 sm:w-44 flex-shrink-0 transition-transform duration-300 hover:scale-105"
    >
      <div className="relative overflow-hidden rounded-lg shadow-lg shadow-black/50 bg-zinc-900">
        <img
          className="w-full h-56 sm:h-60 object-cover bg-zinc-800"
          src={posterSrc}
          alt={title || 'Movie poster'}
          onError={() => setImgError(true)}
        />
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
          <span className="text-red-500 text-sm font-semibold">View Details →</span>
        </div>
      </div>
      <div className="mt-2 px-1">
        <h1 className="text-white text-sm font-semibold truncate">
          {title || 'Movie Title'}
        </h1>
        <h3 className="text-gray-500 text-xs">{year || '—'}</h3>
      </div>
    </div>
  );
};

export default Movie;
