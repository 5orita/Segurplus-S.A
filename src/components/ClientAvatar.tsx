import React, { useState } from 'react';
import { ClientRecord } from '../types/segurplus';

interface ClientAvatarProps {
  client: Pick<ClientRecord, 'name' | 'initials' | 'avatarUrl' | 'iconName' | 'status'>;
  size?: 'sm' | 'md' | 'lg';
  rounded?: 'full' | 'xl';
  showOnlineDot?: boolean;
}

export const ClientAvatar: React.FC<ClientAvatarProps> = ({
  client,
  size = 'md',
  rounded = 'full',
  showOnlineDot = false,
}) => {
  const [imgError, setImgError] = useState(false);

  const sizeClass =
    size === 'lg'
      ? 'w-16 h-16 text-lg'
      : size === 'sm'
      ? 'w-8 h-8 text-xs'
      : 'w-10 h-10 text-sm';

  const radiusClass = rounded === 'xl' ? 'rounded-xl' : 'rounded-full';

  const fallbackBg =
    client.status === 'por_renovar'
      ? 'bg-error-container/50 text-error'
      : client.status === 'prospecto'
      ? 'bg-secondary-fixed/50 text-secondary'
      : 'bg-primary-container text-on-primary';

  const dotBg =
    client.status === 'por_renovar'
      ? 'bg-error'
      : client.status === 'prospecto'
      ? 'bg-secondary-container'
      : 'bg-tertiary-fixed';

  return (
    <div className="relative shrink-0">
      <div
        className={`${sizeClass} ${radiusClass} ${fallbackBg} flex items-center justify-center font-bold overflow-hidden shadow-xs`}
      >
        {client.avatarUrl && !imgError ? (
          <img
            src={client.avatarUrl}
            alt={`Retrato de ${client.name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : client.iconName ? (
          <span className="material-symbols-outlined text-[20px]">
            {client.iconName}
          </span>
        ) : (
          <span>{client.initials}</span>
        )}
      </div>
      {showOnlineDot && (
        <span
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ${dotBg} border-2 border-surface-container-lowest`}
        />
      )}
    </div>
  );
};
