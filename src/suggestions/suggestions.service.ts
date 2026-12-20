import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Suggestion, type SuggestionStatus } from './suggestion.entity';

/** What a player sees of their own suggestions. */
export interface OwnSuggestion {
  id: string;
  text: string;
  status: SuggestionStatus;
  createdAt: Date;
}

/** What the developer sees: the same, plus who sent it. */
export interface ReviewedSuggestion extends OwnSuggestion {
  username: string;
  updatedAt: Date;
}

/** How many of their own suggestions a player sees listed. */
const OWN_LIST = 50;

@Injectable()
export class SuggestionsService {
  constructor(
    @InjectRepository(Suggestion)
    private readonly repo: Repository<Suggestion>,
  ) {}

  async create(userId: string, text: string): Promise<OwnSuggestion> {
    return own(await this.repo.save(this.repo.create({ userId, text })));
  }

  /** The player's own suggestions, newest first, with their status. */
  async mine(userId: string): Promise<OwnSuggestion[]> {
    const rows = await this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: OWN_LIST,
    });
    return rows.map(own);
  }

  /** Every suggestion for the developer, newest first. */
  async all(): Promise<ReviewedSuggestion[]> {
    const rows = await this.repo.find({
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });
    return rows.map(reviewed);
  }

  async setStatus(id: string, status: SuggestionStatus) {
    const s = await this.repo.findOne({
      where: { id },
      relations: { user: true },
    });
    if (!s) throw new NotFoundException('No such suggestion');
    s.status = status;
    return reviewed(await this.repo.save(s));
  }

  async remove(id: string) {
    const r = await this.repo.delete({ id });
    if (!r.affected) throw new NotFoundException('No such suggestion');
  }
}

function own(s: Suggestion): OwnSuggestion {
  return { id: s.id, text: s.text, status: s.status, createdAt: s.createdAt };
}

function reviewed(s: Suggestion): ReviewedSuggestion {
  return {
    ...own(s),
    username: s.user?.username ?? '(deleted account)',
    updatedAt: s.updatedAt,
  };
}
