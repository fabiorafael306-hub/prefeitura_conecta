import type { StatusProtocolo } from '../api/types';

import {
  rotuloStatus,
  STATUS_INFO
} from '../utils/format';

export function SeloStatus({
                             status
                           }: {
  status: StatusProtocolo
}) {

  const classe =
      STATUS_INFO[status]?.classe ?? 'desconhecido';

  return (

      <span className={`badge-status badge-${classe}`}>

      {rotuloStatus(status)}

    </span>

  );
}