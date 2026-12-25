import { BadRequestException } from '@nestjs/common';
import { ProgressService } from './progress.service';

// The package is ESM only, which Jest does not load here; the repository is a stand-in anyway.
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));

function setup(prev: { stars: number } | null, save: object | null = {}) {
  const repo = {
    findOne: jest.fn().mockResolvedValue(prev),
    upsert: jest.fn().mockResolvedValue(undefined),
  };
  const catalog = {
    requireMission: jest.fn((id: string) =>
      Promise.resolve({ id, isExample: id.startsWith('ex') }),
    ),
  };
  const saves = { get: jest.fn().mockResolvedValue(save) };
  const service = new ProgressService(
    repo as never,
    catalog as never,
    saves as never,
  );
  return { repo, service };
}

describe('ProgressService.recordPass', () => {
  it('keeps a first pass', async () => {
    const { repo, service } = setup(null);
    expect(await service.recordPass('u', 'm1', 1)).toEqual({
      missionId: 'm1',
      stars: 1,
      improved: true,
      best: { stars: 1 },
    });
    expect(repo.upsert).toHaveBeenCalledWith(
      { userId: 'u', missionId: 'm1', stars: 1 },
      ['userId', 'missionId'],
    );
  });

  it('keeps better workmanship', async () => {
    const { repo, service } = setup({ stars: 2 });
    const r = await service.recordPass('u', 'm1', 3);
    expect(r.best).toEqual({ stars: 3 });
    expect(repo.upsert).toHaveBeenCalled();
  });

  it('does not replace a better result', async () => {
    const { repo, service } = setup({ stars: 3 });
    const r = await service.recordPass('u', 'm1', 2);
    expect(r).toMatchObject({ improved: false, best: { stars: 3 } });
    expect(repo.upsert).not.toHaveBeenCalled();
  });

  it('refuses examples and builds that were never saved', async () => {
    await expect(
      setup(null).service.recordPass('u', 'ex1', 3),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      setup(null, null).service.recordPass('u', 'm1', 3),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
