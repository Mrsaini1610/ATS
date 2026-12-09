<?php

namespace App\Traits;

trait ResolvesUuidOrIdRouteBinding
{
    /**
     * Allow implicit route model binding by UUID or numeric primary key
     * without triggering MySQL DECIMAL overflow errors on non-numeric UUID strings.
     */
    public function resolveRouteBindingQuery($query, $value, $field = null)
    {
        if ($field !== null) {
            return $query->where($field, $value);
        }

        $val = (string) $value;

        return $query->where(function ($q) use ($val) {
            $q->where('uuid', $val);
            if (ctype_digit($val)) {
                $q->orWhere($this->getQualifiedKeyName(), (int) $val);
            }
        });
    }

    /**
     * Scope query to match UUID (preferred) or numeric PK fallback safely.
     */
    public function scopeWhereUuidOrId($query, $value)
    {
        $val = trim((string) $value);
        if ($val === '') {
            return $query->whereRaw('1 = 0');
        }

        return $query->where(function ($q) use ($val) {
            $q->where($this->qualifyColumn('uuid'), $val);
            if (ctype_digit($val)) {
                $q->orWhere($this->getQualifiedKeyName(), (int) $val);
            }
        });
    }

    /**
     * Find a model instance by UUID (preferred) or numeric PK fallback.
     */
    public static function findByUuidOrId($value): ?static
    {
        if ($value === null || $value === '') {
            return null;
        }

        return static::whereUuidOrId($value)->first();
    }
}
