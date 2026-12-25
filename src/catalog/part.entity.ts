import { Column, Entity, PrimaryColumn } from 'typeorm';

/** A part the player can place: its toolbar group and help text. */
@Entity('parts')
export class Part {
  /** Part type key used by the game engine, e.g. "railL", "cpu", "conv". */
  @PrimaryColumn({ length: 20 })
  type!: string;

  @Column()
  name!: string;

  @Column({ name: 'group_index', type: 'int' })
  groupIndex!: number;

  @Column({ name: 'group_name' })
  groupName!: string;

  @Column({ type: 'text' })
  what!: string;

  @Column({ type: 'text' })
  how!: string;

  @Column({ name: 'sort_order', type: 'int' })
  sortOrder!: number;
}
